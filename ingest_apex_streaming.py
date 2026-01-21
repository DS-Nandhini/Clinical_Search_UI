"""
APEX Lab Data Streaming Ingestion - Parallel Fetch & Index
============================================================
This version uses PostgreSQL server-side cursor for streaming data processing.
Benefits:
- Data is indexed as it's fetched (parallel processing)
- Memory efficient (only holds 1 batch in memory at a time)
- Fault tolerant (already indexed data is preserved on failure)
- Real-time progress tracking
"""

import psycopg2
from psycopg2.extras import RealDictCursor
import requests
from requests.auth import HTTPBasicAuth
import json
import logging
from datetime import datetime, timedelta
from decimal import Decimal
import urllib3
import time
import argparse

# Disable SSL warnings
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# ============================================================
# CONFIGURATION
# ============================================================

POSTGRES_CONFIG = {
    'host': '10.10.100.41',
    'port': 5432,
    'database': 'postgres',
    'user': 'postgres',
    'password': 'Aigh@123'
}

ES_CONFIG = {
    'host': 'https://172.17.88.216:9200',
    'user': 'elastic',
    'password': 'UCEpPvPbuUrm*SjP2+4U',
    'verify_ssl': False
}

NEW_INDEX_NAME = 'apex_lab_results_v1'

# Streaming Configuration
FETCH_BATCH_SIZE = 5000      # Fetch 5000 records at a time from PostgreSQL
BULK_INDEX_BATCH_SIZE = 500  # Index 500 records per bulk request

# Retry Configuration
MAX_RETRIES = 3
RETRY_DELAY = 2  # seconds

# ============================================================
# LOGGING SETUP
# ============================================================

log_filename = f'apex_streaming_ingestion_{datetime.now().strftime("%Y%m%d_%H%M%S")}.log'
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_filename),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# ============================================================
# APEX LAB QUERY (Same as before)
# ============================================================

APEX_LAB_QUERY = """
SELECT DISTINCT ON (
    PatientCode, 
    ServiceRqstNumber, 
    ServiceCode, 
    LabParamCode,
    LabParamFinalResult
)
    COALESCE(Patient.PatientCode, '') AS uhid,
    COALESCE(Patient.PatientName, '') AS patient_name,
    'Apex' AS episode_type,
    Patient.Age AS age,
    Patient.Sex AS sex,
    COALESCE(Patient.CityName, '') AS p_city,
    COALESCE(Patient.StateName, '') AS p_state,
    COALESCE(Patient.ContactNo, '') AS mobileno,
    ServiceRqstHeader.ServiceRqstNumber AS bill_no,
    ServiceRqstHeader.ServiceRqstDate AS billed_datetime,
    VisitServiceHeader.VisitServiceCode AS service_id,
    VisitServiceHeader.VisitServiceName AS service_name,
    VisitService.DepartmentCode AS department_id,
    Department.DepartmentName AS department_name,
    VisitServiceHeader.ServiceCode AS item_id,
    Service.ServiceName AS item_name,
    LabParam.LabParamCode AS parameter_id,
    LabParam.LabParamName AS parameter_name,
    COALESCE(Doctor.DoctorName, '') AS doctor_name,
    LabVisitServiceStatus.LabParamFinalResult AS result,
    COALESCE(LabParam.LabParamUnit, '') AS unit_name,
    LabVisitServiceStatus.LabParamModifiedDate AS resultdatetime,
    COALESCE(LabVisitServiceStatus.LabParamNormalRange, '') AS referencerange,
    CASE 
        WHEN LabVisitServiceStatus.LabParamIsNormal = 1 THEN true
        ELSE false
    END AS normal,
    ServiceRqstHeader.TotalAmt AS bill_amount,
    CASE 
        WHEN ServiceRqstHeader.IsCancelled = 1 THEN true
        ELSE false
    END AS cancelled
FROM public."Apex_ServiceRqstHeader" AS ServiceRqstHeader
INNER JOIN public."Apex_LabVisitServiceStatus" AS LabVisitServiceStatus 
    ON ServiceRqstHeader.ServiceRqstNumber = LabVisitServiceStatus.ServiceRqstNumber
INNER JOIN public."Apex_VisitServiceHeader" AS VisitServiceHeader 
    ON LabVisitServiceStatus.VisitServiceCode = VisitServiceHeader.VisitServiceCode
INNER JOIN public."Apex_VisitService" AS VisitService 
    ON VisitServiceHeader.ServiceCode = VisitService.ServiceCode
INNER JOIN public."Apex_Service" AS Service 
    ON VisitService.ServiceCode = Service.ServiceCode
INNER JOIN public."Apex_LabParam" AS LabParam 
    ON LabVisitServiceStatus.LabParamCode = LabParam.LabParamCode
INNER JOIN public."Apex_Patient" AS Patient 
    ON ServiceRqstHeader.PatientCode = Patient.PatientCode
LEFT JOIN public."Apex_Department" AS Department 
    ON VisitService.DepartmentCode = Department.DepartmentCode
LEFT JOIN public."Apex_Doctor" AS Doctor 
    ON ServiceRqstHeader.DoctorCode = Doctor.DoctorCode
WHERE ServiceRqstHeader.ServiceRqstDate >= %s 
  AND ServiceRqstHeader.ServiceRqstDate < %s
ORDER BY 
    PatientCode, 
    ServiceRqstNumber, 
    ServiceCode, 
    LabParamCode,
    LabParamFinalResult,
    LabVisitServiceStatus.LabParamModifiedDate DESC
"""

# ============================================================
# HELPER FUNCTIONS
# ============================================================

def get_month_range(year, month):
    """Calculate start and end dates for a given month"""
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1)
    else:
        end_date = datetime(year, month + 1, 1)
    return start_date, end_date


def prepare_document(record):
    """Convert database record to Elasticsearch document"""
    doc = {}
    for key, value in record.items():
        if isinstance(value, Decimal):
            doc[key] = float(value)
        elif isinstance(value, datetime):
            doc[key] = value.isoformat()
        else:
            doc[key] = value
    
    doc['data_source'] = 'Apex'
    doc['indexed_at'] = datetime.now().isoformat()
    
    return doc


def bulk_index_batch(batch, session):
    """Index a single batch of documents with retry logic"""
    if not batch:
        return 0, 0
    
    bulk_data = []
    for doc in batch:
        bulk_data.append(json.dumps({"index": {"_index": NEW_INDEX_NAME}}))
        bulk_data.append(json.dumps(doc))
    
    bulk_body = '\n'.join(bulk_data) + '\n'
    
    url = f"{ES_CONFIG['host']}/_bulk"
    headers = {'Content-Type': 'application/x-ndjson'}
    
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = session.post(
                url,
                data=bulk_body,
                headers=headers,
                auth=HTTPBasicAuth(ES_CONFIG['user'], ES_CONFIG['password']),
                verify=ES_CONFIG['verify_ssl'],
                timeout=60
            )
            
            if response.status_code == 200:
                result = response.json()
                errors = result.get('errors', False)
                
                if not errors:
                    return len(batch), 0
                else:
                    # Count failures
                    failed = sum(1 for item in result['items'] if item['index'].get('error'))
                    return len(batch) - failed, failed
            else:
                logger.warning(f"Bulk index attempt {attempt} failed: HTTP {response.status_code}")
                if attempt < MAX_RETRIES:
                    time.sleep(RETRY_DELAY * attempt)
                    
        except Exception as e:
            logger.error(f"Bulk index attempt {attempt} error: {str(e)}")
            if attempt < MAX_RETRIES:
                time.sleep(RETRY_DELAY * attempt)
    
    return 0, len(batch)


def create_index_if_not_exists(session):
    """Create Elasticsearch index with mapping if it doesn't exist"""
    check_url = f"{ES_CONFIG['host']}/{NEW_INDEX_NAME}"
    
    try:
        response = session.head(
            check_url,
            auth=HTTPBasicAuth(ES_CONFIG['user'], ES_CONFIG['password']),
            verify=ES_CONFIG['verify_ssl']
        )
        
        if response.status_code == 200:
            logger.info(f"Index '{NEW_INDEX_NAME}' already exists")
            return True
    except Exception as e:
        logger.debug(f"Index check error: {str(e)}")
    
    # Create index with mapping
    mapping = {
        "mappings": {
            "properties": {
                "uhid": {"type": "keyword"},
                "patient_name": {"type": "text"},
                "episode_type": {"type": "keyword"},
                "age": {"type": "text"},
                "sex": {"type": "keyword"},
                "p_city": {"type": "keyword"},
                "p_state": {"type": "keyword"},
                "mobileno": {"type": "keyword"},
                "bill_no": {"type": "keyword"},
                "billed_datetime": {"type": "date"},
                "service_id": {"type": "keyword"},
                "service_name": {"type": "text"},
                "department_id": {"type": "keyword"},
                "department_name": {"type": "text"},
                "item_id": {"type": "keyword"},
                "item_name": {"type": "text"},
                "parameter_id": {"type": "keyword"},
                "parameter_name": {"type": "text"},
                "doctor_name": {"type": "text"},
                "result": {"type": "text"},
                "unit_name": {"type": "keyword"},
                "resultdatetime": {"type": "date"},
                "referencerange": {"type": "text"},
                "normal": {"type": "boolean"},
                "bill_amount": {"type": "float"},
                "cancelled": {"type": "boolean"},
                "data_source": {"type": "keyword"},
                "indexed_at": {"type": "date"}
            }
        }
    }
    
    try:
        response = session.put(
            check_url,
            json=mapping,
            auth=HTTPBasicAuth(ES_CONFIG['user'], ES_CONFIG['password']),
            verify=ES_CONFIG['verify_ssl']
        )
        
        if response.status_code in [200, 201]:
            logger.info(f"Created index '{NEW_INDEX_NAME}' with mapping")
            return True
        else:
            logger.error(f"Failed to create index: HTTP {response.status_code} - {response.text}")
            return False
    except Exception as e:
        logger.error(f"Error creating index: {str(e)}")
        return False


# ============================================================
# STREAMING INGESTION FUNCTION
# ============================================================

def ingest_month_streaming(year, month):
    """
    Stream data from PostgreSQL and index to Elasticsearch in parallel
    Uses server-side cursor for memory-efficient processing
    """
    logger.info("=" * 80)
    logger.info(f"STREAMING INGESTION: {year}-{month:02d}")
    logger.info("=" * 80)
    
    start_time = datetime.now()
    start_date, end_date = get_month_range(year, month)
    
    logger.info(f"Date Range: {start_date.date()} to {end_date.date()}")
    logger.info(f"Fetch Batch Size: {FETCH_BATCH_SIZE}")
    logger.info(f"Index Batch Size: {BULK_INDEX_BATCH_SIZE}")
    
    # Initialize counters
    total_fetched = 0
    total_indexed = 0
    total_failed = 0
    batch_count = 0
    
    pg_conn = None
    cursor = None
    session = requests.Session()
    
    try:
        # Create index if needed
        if not create_index_if_not_exists(session):
            logger.error("Failed to create/verify index")
            return False
        
        # Connect to PostgreSQL
        logger.info("Connecting to PostgreSQL...")
        pg_conn = psycopg2.connect(**POSTGRES_CONFIG)
        
        # Use server-side cursor (named cursor) for streaming
        cursor_name = f"apex_cursor_{year}_{month}"
        cursor = pg_conn.cursor(cursor_name, cursor_factory=RealDictCursor)
        cursor.itersize = FETCH_BATCH_SIZE  # Fetch size for cursor
        
        logger.info(f"Executing query with server-side cursor '{cursor_name}'...")
        cursor.execute(APEX_LAB_QUERY, (start_date, end_date))
        
        logger.info("Starting streaming ingestion...")
        logger.info("-" * 80)
        
        index_batch = []
        
        # Stream records from cursor
        while True:
            # Fetch next batch from PostgreSQL
            records = cursor.fetchmany(FETCH_BATCH_SIZE)
            
            if not records:
                break  # No more records
            
            total_fetched += len(records)
            
            # Process and accumulate for indexing
            for record in records:
                doc = prepare_document(dict(record))
                index_batch.append(doc)
                
                # When we have enough for bulk indexing, index it
                if len(index_batch) >= BULK_INDEX_BATCH_SIZE:
                    batch_count += 1
                    indexed, failed = bulk_index_batch(index_batch, session)
                    total_indexed += indexed
                    total_failed += failed
                    
                    if batch_count % 10 == 0:  # Progress every 10 batches
                        logger.info(f"Progress: Fetched {total_fetched:,} | Indexed {total_indexed:,} | "
                                  f"Failed {total_failed} | Batches {batch_count}")
                    
                    index_batch = []  # Clear batch
        
        # Index remaining records
        if index_batch:
            batch_count += 1
            indexed, failed = bulk_index_batch(index_batch, session)
            total_indexed += indexed
            total_failed += failed
        
        end_time = datetime.now()
        duration = (end_time - start_time).total_seconds()
        
        logger.info("-" * 80)
        logger.info("INGESTION SUMMARY")
        logger.info("-" * 80)
        logger.info(f"Total Records Fetched:  {total_fetched:,}")
        logger.info(f"Total Records Indexed:  {total_indexed:,}")
        logger.info(f"Total Failed:           {total_failed}")
        logger.info(f"Total Batches:          {batch_count}")
        logger.info(f"Success Rate:           {(total_indexed/total_fetched*100) if total_fetched > 0 else 0:.2f}%")
        logger.info(f"Duration:               {duration:.2f} seconds ({duration/60:.2f} minutes)")
        logger.info(f"Records/second:         {total_fetched/duration if duration > 0 else 0:.2f}")
        logger.info("=" * 80)
        
        success = total_failed == 0
        return success
        
    except Exception as e:
        logger.error(f"Error during streaming ingestion: {str(e)}", exc_info=True)
        return False
        
    finally:
        if cursor:
            cursor.close()
        if pg_conn:
            pg_conn.close()
        session.close()


# ============================================================
# MAIN EXECUTION
# ============================================================

def main():
    parser = argparse.ArgumentParser(description='APEX Lab Data Streaming Ingestion')
    parser.add_argument('--year', type=int, required=True, help='Year to ingest')
    parser.add_argument('--month', type=int, required=True, help='Month to ingest (1-12)')
    
    args = parser.parse_args()
    
    logger.info("")
    logger.info("=" * 80)
    logger.info("APEX LAB DATA - STREAMING INGESTION")
    logger.info("=" * 80)
    logger.info(f"Target: {args.year}-{args.month:02d}")
    logger.info(f"Index: {NEW_INDEX_NAME}")
    logger.info(f"Log File: {log_filename}")
    logger.info("=" * 80)
    logger.info("")
    
    success = ingest_month_streaming(args.year, args.month)
    
    if success:
        logger.info("Streaming ingestion completed successfully!")
        return 0
    else:
        logger.error("Streaming ingestion completed with errors")
        return 1


if __name__ == "__main__":
    exit(main())
