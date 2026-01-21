"""
Apex Lab Data Monthly Ingestion Script
Ingests Apex lab data month-by-month into Elasticsearch
Target Index: apex_lab_results_v1
Source: PostgreSQL DataLake_Postgres database

IMPORTANT:
- This script is for Apex data ONLY
- Does NOT touch HIS data or HIS Elasticsearch indexes
- Uses deterministic document IDs to prevent duplicates
- Ingests sequentially (one month at a time)
"""

import os
import psycopg2
import requests
from requests.auth import HTTPBasicAuth
from dotenv import load_dotenv
from datetime import datetime
import hashlib
import logging
import json
import warnings
from urllib3.exceptions import InsecureRequestWarning

warnings.filterwarnings('ignore', category=InsecureRequestWarning)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv()

# PostgreSQL Configuration (DataLake_Postgres)
PG_CONFIG = {
    'host': os.getenv('POSTGRES_HOST', '10.10.100.41'),
    'port': int(os.getenv('POSTGRES_PORT', 5432)),
    'database': os.getenv('POSTGRES_DATABASE', 'postgres'),
    'user': os.getenv('POSTGRES_USER', 'postgres'),
    'password': os.getenv('POSTGRES_PASSWORD', 'Aigh@123')
}

# Elasticsearch Configuration
ES_HOST = os.getenv('ELASTIC_HOST', 'https://172.17.88.216:9200')
ES_USERNAME = os.getenv('ELASTIC_USERNAME', 'elastic')
ES_PASSWORD = os.getenv('ELASTIC_PASSWORD', 'UCEpPvPbuUrm*SjP2+4U')
ES_INDEX = 'apex_lab_results_v1'

# Batch size for bulk operations
BATCH_SIZE = 1000

# Date range for ingestion
START_YEAR = 2019
START_MONTH = 12
END_YEAR = 2025  # Current year
END_MONTH = 12   # Current month


def get_postgres_connection():
    """Establish connection to PostgreSQL database"""
    try:
        conn = psycopg2.connect(**PG_CONFIG)
        logger.info(f"Connected to PostgreSQL: {PG_CONFIG['host']}/{PG_CONFIG['database']}")
        return conn
    except Exception as e:
        logger.error(f"Failed to connect to PostgreSQL: {e}")
        raise


def get_elasticsearch_client():
    """Create Elasticsearch client using requests"""
    try:
        session = requests.Session()
        session.auth = HTTPBasicAuth(ES_USERNAME, ES_PASSWORD)
        session.verify = False
        
        # Test connection
        response = session.get(f"{ES_HOST}/")
        if response.status_code in [200, 401]:
            logger.info(f"Connected to Elasticsearch: {ES_HOST}")
            return session
        else:
            raise Exception(f"Elasticsearch returned status {response.status_code}")
    except Exception as e:
        logger.error(f"Failed to connect to Elasticsearch: {e}")
        raise


def create_index(es):
    """Create Elasession):
    """Create Elasticsearch index with proper mappings"""
    index_mapping = {
        "mappings": {
            "properties": {
                "uhid": {"type": "keyword"},
                "patient_name": {
                    "type": "text",
                    "fields": {"keyword": {"type": "keyword"}}
                },
                "episode_type": {"type": "keyword"},
                "age": {"type": "integer"},
                "sex": {"type": "keyword"},
                "p_city": {"type": "keyword"},
                "p_state": {"type": "keyword"},
                "mobileno": {"type": "keyword"},
                "bill_no": {"type": "keyword"},
                "billed_datetime": {"type": "date"},
                "service_id": {"type": "keyword"},
                "service_name": {"type": "keyword"},
                "department_id": {"type": "keyword"},
                "department_name": {"type": "keyword"},
                "item_id": {"type": "keyword"},
                "item_name": {"type": "keyword"},
                "parameter_id": {"type": "keyword"},
                "parameter_name": {
                    "type": "text",
                    "fields": {"keyword": {"type": "keyword"}}
                },
                "doctor_name": {"type": "keyword"},
                "result": {"type": "text"},
                "unit_name": {"type": "keyword"},
                "resultdatetime": {"type": "date"},
                "referencerange": {"type": "text"},
                "normal": {"type": "keyword"},
                "bill_amount": {"type": "float"},
                "cancelled": {"type": "boolean"},
                "indexed_at": {"type": "date"},
                "ingestion_month": {"type": "keyword"}
            }
        },
        "settings": {
            "number_of_shards": 1,
            "number_of_replicas": 1
        }
    }
    
    try:
        # Check if index exists
        response = session.head(f"{ES_HOST}/{ES_INDEX}")
        if response.status_code == 200:
            logger.info(f"Index '{ES_INDEX}' already exists")
        else:
            # Create index
            response = session.put(f"{ES_HOST}/{ES_INDEX}", json=index_mapping)
            response.raise_for_status(
    except Exception as e:
        logger.error(f"Error creating index: {e}")
        raise


def generate_document_id(uhid, bill_no, service_id, parameter_id, result):
    """
    Generate deterministic document ID to prevent duplicates
    Uses: uhid + bill_no + service_id + parameter_id + normalized_result
    """
    # Normalize result (remove whitespace, convert to lowercase)
    normalized_result = str(result).strip().lower() if result else ""
    
    # Create unique string
    unique_string = f"{uhid}|{bill_no}|{service_id}|{parameter_id}|{normalized_result}"
    
    # Generate MD5 hash
    doc_id = hashlib.md5(unique_string.encode('utf-8')).hexdigest()
    return doc_id


def load_apex_query(start_date, end_date):
    """
    Load Apex lab query with dynamic date filtering
    """
    query = f"""
SELECT DISTINCT ON (
    srh."PatientCode",
    srh."ServiceRqstNumber",
    sh."ServiceCode",
    lrr."LabParamCode",
    lrr."LabParamFinalResult"
)
    srh."PatientCode" AS uhid,
    srh."PatientName" AS patient_name,
    CASE 
        WHEN srh."PatientCaseTypeACode" = 'PATIENTCASEIPD' THEN 'IP'
        WHEN srh."PatientCaseTypeACode" = 'PATIENTCASEOPD' THEN 'OP'
        ELSE NULL
    END AS episode_type,
    srh."PatientAge" AS age,
    CASE
        WHEN srh."GenderACode" = 'GENDERMALE' THEN 'Male'
        WHEN srh."GenderACode" = 'GENDERFEMALE' THEN 'Female'
        ELSE NULL
    END AS sex,
    pa."PersonAddress2" AS p_city,
    pa."PersonAddress3" AS p_state,
    ph."LocalMobile" AS mobileno,
    srh."ServiceRqstNumber" AS bill_no,
    srh."ServiceRqstDate" AS billed_datetime,
    sh."ServiceCode" AS service_id,
    sh."ServiceName" AS service_name,
    NULL::VARCHAR AS department_id,
    NULL::VARCHAR AS department_name,
    NULL::VARCHAR AS item_id,
    NULL::VARCHAR AS item_name,
    lph."LabParamCode" AS parameter_id,
    lph."LabParamName" AS parameter_name,
    srh."DoctorCode" AS doctor_name,
    lrr."LabParamFinalResult" AS result,
    lrr."AnalytePrimaryUnitACode" AS unit_name,
    lrr."LabResultDate" AS resultdatetime,
    lrr."RefRangeLimitInText" AS referencerange,
    lrr."LabParamHLFlagACode" AS normal,
    srh."ServiceRqstGrossAmt" AS bill_amount,
    NULL::BOOLEAN AS cancelled
FROM "Apex_ServiceRqstHeader" srh
INNER JOIN "Apex_LabVisitServiceStatus" lvss
    ON srh."ServiceRqstNumber" = lvss."ServiceRqstNumber"
INNER JOIN "Apex_PersonHeader" ph
    ON srh."PatientCode" = ph."PersonCode"
INNER JOIN "Apex_ServiceHeader" sh
    ON lvss."ServiceRqstRenderServiceCode" = sh."ServiceCode"
   AND sh."IsCurrentActiveRecord" = TRUE
INNER JOIN "Apex_LabResultHeader" lrh
    ON lvss."ServiceRqstNumber" = lrh."LabRequestNumber"
INNER JOIN "Apex_LabReportResult" lrr
    ON lrh."LabResultNumber" = lrr."LabResultNumber"
   AND lvss."ServiceOrderNumber" = lrr."ServiceOrderNumber"
   AND lvss."ServiceRqstNumber" = lrr."ServiceRqstNumber"
LEFT JOIN "Apex_LabParamHeader" lph
    ON lrr."LabParamCode" = lph."LabParamCode"
LEFT JOIN "apex_personaddress" pa
    ON srh."PatientCode" = pa."PersonCode"
WHERE srh."ServiceRqstDate" >= '{start_date}'
  AND srh."ServiceRqstDate" < '{end_date}'
ORDER BY 
    srh."PatientCode",
    srh."ServiceRqstNumber",
    sh."ServiceCode",
    lrr."LabParamCode",
    lrr."LabParamFinalResult";
"""
    return query


def bulk_index_documents(session, documents):
    """Bulk index documents using Elasticsearch bulk API"""
    bulk_data = []
    
    for doc in documents:
        # Action line
        action = {"index": {"_index": ES_INDEX, "_id": doc['_id']}}
        bulk_data.append(json.dumps(action))
        # Document line
        bulk_data.append(json.dumps(doc['_source']))
    
    if not bulk_data:
        return 0, 0
    
    # Join with newlines and add final newline
    ndjson_data = '\n'.join(bulk_data) + '\n'
    
    try:
        response = session.post(
            f"{ES_HOST}/_bulk",
            data=ndjson_data,
            headers={'Content-Type': 'application/x-ndjson'}
        )
        response.raise_for_status()
        result = response.json()
        
        # Count successes and failures
        indexed = 0
        failed = 0
        for item in result.get('items', []):
            if 'index' in item:
                if item['index'].get('status') in [200, 201]:
                    indexed += 1
                else:
                    failed += 1
        
        return indexed, failed
    except Exception as e:
        logger.error(f"Bulk indexing error: {e}")
        return 0, len(documents)


def ingest_month(pg_conn, session, year, month):
    """
    Ingest data for a specific month
    """
    # Calculate date range
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1)
    else:
        end_date = datetime(year, month + 1, 1)
    
    month_str = start_date.strftime('%Y-%m')
    
    logger.info("=" * 80)
    logger.info(f"Processing Month: {month_str}")
    logger.info(f"Date Range: {start_date.date()} to {end_date.date()} (exclusive)")
    logger.info("=" * 80)
    
    try:
        # Load query with date filter
        sql_query = load_apex_query(
            start_date.strftime('%Y-%m-%d %H:%M:%S'),
            end_date.strftime('%Y-%m-%d %H:%M:%S')
        )
        
        # Execute query
        cursor = pg_conn.cursor(name=f'apex_cursor_{month_str}')
        logger.info(f"Executing query for {month_str}...")
        cursor.execute(sql_query)
        
        logger.info("Fetching data in batches...")
        
        # Bulk index documents
        total_indexed = 0
        total_failed = 0
        
        while True:
            rows = cursor.fetchmany(BATCH_SIZE)
            if not rows:
                break
            
            # Generate documents for this batch
            documents = []
            for row in rows:
                # Generate deterministic document ID
                doc_id = generate_document_id(
                    uhid=row[0],
                    bill_no=row[8],
                    service_id=row[10],
                    parameter_id=row[16],
                    result=row[19]
                )
                
                doc = {
                    '_index': ES_INDEX,
                    '_id': doc_id,
                    '_source': {
                        'uhid': row[0],
                        'patient_name': row[1],
                        'episode_type': row[2],
                        'age': int(row[3]) if row[3] is not None else None,
                        'sex': row[4],
                        'p_city': row[5],
                        'p_state': row[6],
                        'mobileno': row[7],
                        'bill_no': row[8],
                        'billed_datetime': row[9].isoformat() if row[9] else None,
                        'service_id': row[10],
                        'service_name': row[11],
                        'department_id': row[12],
                        'department_name': row[13],
                        'item_id': row[14],
                        'item_name': row[15],
                        'parameter_id': row[16],
                        'parameter_name': row[17],
                        'doctor_name': row[18],
                        'result': row[19],
    session = None
    
    try:
        # Connect to databases
        pg_conn = get_postgres_connection()
        session = get_elasticsearch_client()
        
        # Create index if needed
        create_index(session)
        
        # Generate list of months to process
        months_to_process = []
        current_date = datetime(START_YEAR, START_MONTH, 1)
        end_date = datetime(END_YEAR, END_MONTH, 1)
        
        while current_date <= end_date:
            months_to_process.append((current_date.year, current_date.month))
            if current_date.month == 12:
                current_date = datetime(current_date.year + 1, 1, 1)
            else:
                current_date = datetime(current_date.year, current_date.month + 1, 1)
        
        logger.info(f"Total months to process: {len(months_to_process)}")
        print()
        
        # Process each month sequentially
        overall_indexed = 0
        overall_failed = 0
        
        for year, month in months_to_process:
            indexed, failed = ingest_month(pg_conn, session, year, month)
            overall_indexed += indexed
            overall_failed += failed
            print()
        
        # Final summary
        print("=" * 80)
        print("INGESTION COMPLETE")
        print("=" * 80)
        print(f"Total months processed: {len(months_to_process)}")
        print(f"Total documents indexed: {overall_indexed:, {END_YEAR}-{END_MONTH:02d}")
    print(f"Batch Size: {BATCH_SIZE}")
    print("=" * 80)
    print()
    
    pg_conn = None
    es = None
    
    try:
        # Connect to databases
        pg_conn = get_postgres_connection()
        es = get_elasticsearch_client()
        
        # Create index if needed
        create_index(es)
        
        # Generate list of months to process
        months_to_process = []
        current_date = datetime(START_YEAR, START_MONTH, 1)
        end_date = datetime(END_YEAR, END_MONTH, 1)
        
        while current_date <= end_date:
            months_to_process.append((current_date.year, current_date.month))
            if current_date.month == 12:
                current_date = datetime(current_date.year + 1, 1, 1)
            else:
                current_date = datetime(current_date.year, current_date.month + 1, 1)
        
        logger.info(f"Total months to process: {len(months_to_process)}")
        print()
        
        # Process each month sequentially
        overall_indexed = 0
        overall_failed = 0
        
        for year, month in months_to_process:
            indexed, failed = ingest_month(pg_conn, es, year, month)
            overall_indexed += indexed
            overall_failed += failed
            print()
        
        # Final summary
        print("=" * 80)
        print("INGESTION COMPLETE")
        print("=" * 80)
        print(f"Total months processed: {len(months_to_process)}")
        print(f"Total documents indexed: {overall_indexed}")
        print(f"Total failures: {overall_failed}")
        print("=" * 80)
        
    except Exception as e:
        logger.error(f"Ingestion failed: {e}")
        raise
    finally:
        if pg_conn:
            pg_conn.close()
            logger.info("PostgreSQL connection closed")


if __name__ == "__main__":
    main()
