"""
Apex Lab Data Ingestion Script - Month-wise Performance Testing
"""

import os
import sys
import logging
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime
import time
from typing import List, Dict, Any
import argparse
import json

# Import the existing ElasticsearchClient
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))
from es_client import ElasticsearchClient

# Configuration
DB_CONFIG = {
    'host': '10.10.100.41',
    'port': 5432,
    'database': 'postgres',
    'user': 'postgres',
    'password': 'Aigh@123'
}

ES_CONFIG = {
    'host': 'https://172.17.88.216:9200',
    'username': 'elastic',
    'password': 'UCEpPvPbuUrm*SjP2+4U'
}

NEW_INDEX_NAME = 'apex_lab_results_v1'
BULK_SIZE = 500
MAX_RETRIES = 3

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(f'apex_ingestion_{datetime.now().strftime("%Y%m%d_%H%M%S")}.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# SQL Query
APEX_LAB_QUERY = """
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
    lrr."LabResultDate" AS result_datetime,
    lrr."RefRangeLimitInText" AS reference_range,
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
WHERE srh."ServiceRqstDate" >= %s
  AND srh."ServiceRqstDate" < %s
ORDER BY 
    srh."PatientCode",
    srh."ServiceRqstNumber",
    sh."ServiceCode",
    lrr."LabParamCode",
    lrr."LabParamFinalResult";
"""

INDEX_MAPPING = {
    "settings": {"number_of_shards": 1, "number_of_replicas": 1, "refresh_interval": "30s"},
    "mappings": {
        "properties": {
            "uhid": {"type": "keyword"},
            "patient_name": {"type": "text"},
            "episode_type": {"type": "keyword"},
            "age": {"type": "keyword"},
            "sex": {"type": "keyword"},
            "p_city": {"type": "text"},
            "p_state": {"type": "text"},
            "mobileno": {"type": "keyword"},
            "bill_no": {"type": "keyword"},
            "billed_datetime": {"type": "date"},
            "service_id": {"type": "keyword"},
            "service_name": {"type": "text", "fields": {"keyword": {"type": "keyword"}}},
            "department_id": {"type": "keyword"},
            "department_name": {"type": "text"},
            "item_id": {"type": "keyword"},
            "item_name": {"type": "text", "fields": {"keyword": {"type": "keyword"}}},
            "parameter_id": {"type": "keyword"},
            "parameter_name": {"type": "text", "fields": {"keyword": {"type": "keyword"}}},
            "doctor_name": {"type": "text"},
            "result": {"type": "text"},
            "unit_name": {"type": "keyword"},
            "result_datetime": {"type": "date"},
            "reference_range": {"type": "text"},
            "normal": {"type": "keyword"},
            "bill_amount": {"type": "float"},
            "cancelled": {"type": "boolean"},
            "ingestion_timestamp": {"type": "date"},
            "data_source": {"type": "keyword"}
        }
    }
}

def get_month_range(year: int, month: int):
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1)
    else:
        end_date = datetime(year, month + 1, 1)
    return start_date, end_date

def create_index_if_not_exists(es_client: ElasticsearchClient, index_name: str) -> bool:
    try:
        if es_client.indices_exists(index_name):
            logger.info(f"✅ Index '{index_name}' already exists")
            return True
        logger.info(f"📝 Creating new index: {index_name}")
        response = es_client.session.put(f"{es_client.host}/{index_name}", json=INDEX_MAPPING)
        response.raise_for_status()
        logger.info(f"✅ Index created successfully")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to create index: {str(e)}")
        return False

def fetch_apex_data(year: int, month: int) -> List[Dict[str, Any]]:
    start_date, end_date = get_month_range(year, month)
    logger.info(f"📊 Fetching Apex data for {year}-{month:02d}")
    logger.info(f"   Date range: {start_date} to {end_date}")
    
    conn = None
    cursor = None
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        query_start = time.time()
        cursor.execute(APEX_LAB_QUERY, (start_date, end_date))
        records = cursor.fetchall()
        query_duration = time.time() - query_start
        logger.info(f"✅ Fetched {len(records)} records in {query_duration:.2f} seconds")
        return [dict(record) for record in records]
    except Exception as e:
        logger.error(f"❌ Database query failed: {str(e)}")
        raise
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

def prepare_document(record: Dict[str, Any]) -> Dict[str, Any]:
    from decimal import Decimal
    import re
    doc = {}
    doc['ingestion_timestamp'] = datetime.now().isoformat()
    doc['data_source'] = 'apex'
    
    for key, value in record.items():
        if key == 'age' and value:
            # Extract numeric part from age string like "39 Yrs 6 Mth"
            age_match = re.match(r'(\d+)', str(value))
            doc[key] = int(age_match.group(1)) if age_match else None
        elif isinstance(value, Decimal):
            doc[key] = float(value)
        elif isinstance(value, datetime):
            doc[key] = value.isoformat()
        elif value is None or value == '':
            doc[key] = None  # Keep as None
        else:
            doc[key] = value
    
    return doc

def bulk_index_documents(es_client: ElasticsearchClient, index_name: str, documents: List[Dict[str, Any]]) -> tuple:
    success_count = 0
    error_count = 0
    bulk_lines = []
    for doc in documents:
        bulk_lines.append(json.dumps({"index": {"_index": index_name}}))
        bulk_lines.append(json.dumps(doc))
    bulk_data = "\n".join(bulk_lines) + "\n"
    
    for attempt in range(MAX_RETRIES):
        try:
            response = es_client.session.post(f"{es_client.host}/_bulk", data=bulk_data, headers={"Content-Type": "application/x-ndjson"})
            response.raise_for_status()
            result = response.json()
            if result.get('errors'):
                for item in result.get('items', []):
                    if 'index' in item:
                        if item['index'].get('status') in [200, 201]:
                            success_count += 1
                        else:
                            error_count += 1
                            # Log first 3 errors for debugging
                            if error_count <= 3:
                                logger.error(f"Index error: {item['index'].get('error', 'Unknown error')}")
            else:
                success_count = len(documents)
            break
        except Exception as e:
            error_count = len(documents)
            logger.error(f"Bulk request failed: {str(e)}")
            logger.error(f"❌ Attempt {attempt + 1} failed: {str(e)}")
            if attempt < MAX_RETRIES - 1:
                time.sleep(2 ** attempt)
    return success_count, error_count

def ingest_month_data(year: int, month: int):
    logger.info("=" * 80)
    logger.info(f"🚀 APEX LAB DATA INGESTION - {year}-{month:02d}")
    logger.info("=" * 80)
    logger.info(f"Target Index: {NEW_INDEX_NAME} (ISOLATED)")
    logger.info("")
    
    overall_start = time.time()
    try:
        logger.info("🔌 Connecting to Elasticsearch...")
        es_client = ElasticsearchClient(ES_CONFIG['host'], ES_CONFIG['username'], ES_CONFIG['password'])
        es_client.info()
        logger.info("✅ Connected to Elasticsearch\n")
        
        if not create_index_if_not_exists(es_client, NEW_INDEX_NAME):
            logger.error("❌ Failed to create index. Aborting.")
            return
        logger.info("")
        
        fetch_start = time.time()
        records = fetch_apex_data(year, month)
        fetch_duration = time.time() - fetch_start
        
        if not records:
            logger.warning("⚠️  No records found")
            return
        
        logger.info(f"📦 Total records: {len(records)}")
        logger.info(f"⏱️  Fetch time: {fetch_duration:.2f} seconds\n")
        
        logger.info(f"📤 Starting bulk indexing (batch size: {BULK_SIZE})...")
        index_start = time.time()
        total_success = 0
        total_errors = 0
        
        for i in range(0, len(records), BULK_SIZE):
            batch = records[i:i + BULK_SIZE]
            batch_num = (i // BULK_SIZE) + 1
            total_batches = (len(records) + BULK_SIZE - 1) // BULK_SIZE
            logger.info(f"   Batch {batch_num}/{total_batches} ({len(batch)} records)...")
            documents = [prepare_document(rec) for rec in batch]
            success, errors = bulk_index_documents(es_client, NEW_INDEX_NAME, documents)
            total_success += success
            total_errors += errors
            logger.info(f"   ✅ Batch {batch_num}: {success} indexed, {errors} errors")
        
        index_duration = time.time() - index_start
        overall_duration = time.time() - overall_start
        
        logger.info("")
        logger.info("=" * 80)
        logger.info("📊 INGESTION SUMMARY")
        logger.info("=" * 80)
        logger.info(f"Index: {NEW_INDEX_NAME}")
        logger.info(f"Month: {year}-{month:02d}")
        logger.info(f"Records Fetched: {len(records)}")
        logger.info(f"Successfully Indexed: {total_success}")
        logger.info(f"Errors: {total_errors}")
        logger.info(f"Success Rate: {(total_success / len(records) * 100):.2f}%")
        logger.info(f"⏱️  Fetch Time: {fetch_duration:.2f} seconds")
        logger.info(f"⏱️  Index Time: {index_duration:.2f} seconds")
        logger.info(f"⏱️  Total Time: {overall_duration:.2f} seconds")
        logger.info("=" * 80)
    except Exception as e:
        logger.error(f"❌ FATAL ERROR: {str(e)}", exc_info=True)
        raise

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Ingest Apex lab data month-wise')
    parser.add_argument('--year', type=int, default=2019, help='Year (default: 2019)')
    parser.add_argument('--month', type=int, default=12, help='Month (1-12, default: 12)')
    args = parser.parse_args()
    
    if not 1 <= args.month <= 12:
        logger.error("❌ Invalid month. Must be between 1 and 12.")
        sys.exit(1)
    
    try:
        ingest_month_data(args.year, args.month)
        logger.info("✅ Ingestion completed successfully")
    except Exception as e:
        logger.error(f"❌ Ingestion failed: {str(e)}")
        sys.exit(1)
