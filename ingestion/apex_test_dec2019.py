"""
Apex Lab Data Test Ingestion - December 2019 ONLY
Tests end-to-end ingestion using the same es_client.py wrapper as HIS system
"""

import os
import psycopg2
from es_client import ElasticsearchClient
from dotenv import load_dotenv
from datetime import datetime
import hashlib
import logging
import time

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

# Test date range - DECEMBER 2019 ONLY
START_DATE = '2019-12-01 00:00:00'
END_DATE = '2020-01-01 00:00:00'


def get_postgres_connection():
    """Establish connection to PostgreSQL database"""
    try:
        conn = psycopg2.connect(**PG_CONFIG)
        logger.info(f"✓ Connected to PostgreSQL: {PG_CONFIG['host']}/{PG_CONFIG['database']}")
        return conn
    except Exception as e:
        logger.error(f"✗ Failed to connect to PostgreSQL: {e}")
        raise


def get_elasticsearch_client():
    """Create Elasticsearch client using proven es_client.py wrapper"""
    try:
        es = ElasticsearchClient(ES_HOST, ES_USERNAME, ES_PASSWORD, verify_certs=False)
        
        # Test connection
        if es.ping():
            logger.info(f"✓ Connected to Elasticsearch: {ES_HOST}")
            return es
        else:
            raise Exception("Elasticsearch ping failed")
    except Exception as e:
        logger.error(f"✗ Failed to connect to Elasticsearch: {e}")
        raise


def create_index(es):
    """Create Elasticsearch index with proper mappings"""
    import requests
    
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
        # Use es_client session
        response = es.session.head(f"{ES_HOST}/{ES_INDEX}")
        if response.status_code == 200:
            logger.info(f"✓ Index '{ES_INDEX}' already exists")
        else:
            response = es.session.put(f"{ES_HOST}/{ES_INDEX}", json=index_mapping)
            response.raise_for_status()
            logger.info(f"✓ Created index '{ES_INDEX}'")
    except Exception as e:
        logger.error(f"✗ Error with index: {e}")
        raise


def generate_document_id(uhid, bill_no, service_id, parameter_id, result):
    """Generate deterministic document ID to prevent duplicates"""
    normalized_result = str(result).strip().lower() if result else ""
    unique_string = f"{uhid}|{bill_no}|{service_id}|{parameter_id}|{normalized_result}"
    doc_id = hashlib.md5(unique_string.encode('utf-8')).hexdigest()
    return doc_id


def load_apex_query():
    """Load Apex lab query for December 2019"""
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
WHERE srh."ServiceRqstDate" >= '{START_DATE}'
  AND srh."ServiceRqstDate" < '{END_DATE}'
ORDER BY 
    srh."PatientCode",
    srh."ServiceRqstNumber",
    sh."ServiceCode",
    lrr."LabParamCode",
    lrr."LabParamFinalResult";
"""
    return query


def bulk_index_documents(es, documents):
    """Bulk index documents using Elasticsearch bulk API via es_client"""
    import json
    
    bulk_data = []
    for doc in documents:
        action = {"index": {"_index": ES_INDEX, "_id": doc['_id']}}
        bulk_data.append(json.dumps(action))
        bulk_data.append(json.dumps(doc['_source']))
    
    if not bulk_data:
        return 0, 0
    
    ndjson_data = '\n'.join(bulk_data) + '\n'
    
    try:
        response = es.session.post(
            f"{ES_HOST}/_bulk",
            data=ndjson_data,
            headers={'Content-Type': 'application/x-ndjson'}
        )
        response.raise_for_status()
        result = response.json()
        
        indexed = 0
        failed = 0
        for item in result.get('items', []):
            if 'index' in item:
                if item['index'].get('status') in [200, 201]:
                    indexed += 1
                else:
                    failed += 1
                    logger.warning(f"Failed item: {item['index'].get('error', 'Unknown error')}")
        
        return indexed, failed
    except Exception as e:
        logger.error(f"Bulk indexing error: {e}")
        return 0, len(documents)


def main():
    """Main entry point - Test run for December 2019"""
    print("=" * 80)
    print("APEX LAB TEST INGESTION - DECEMBER 2019 ONLY")
    print("=" * 80)
    print(f"Source: PostgreSQL ({PG_CONFIG['host']}/{PG_CONFIG['database']})")
    print(f"Target: Elasticsearch ({ES_HOST}/{ES_INDEX})")
    print(f"Date Range: {START_DATE} to {END_DATE}")
    print(f"Batch Size: {BATCH_SIZE}")
    print(f"Using: es_client.py wrapper (same as HIS system)")
    print("=" * 80)
    print()
    
    start_time = time.time()
    
    pg_conn = None
    es = None
    
    try:
        # Connect to databases
        pg_conn = get_postgres_connection()
        es = get_elasticsearch_client()
        
        # Create index if needed
        create_index(es)
        
        # Load and execute query
        sql_query = load_apex_query()
        logger.info("Executing Apex query for December 2019...")
        
        cursor = pg_conn.cursor(name='apex_test_cursor')
        cursor.execute(sql_query)
        
        logger.info("Fetching and indexing data in batches...")
        print()
        
        total_indexed = 0
        total_failed = 0
        batch_count = 0
        
        while True:
            rows = cursor.fetchmany(BATCH_SIZE)
            if not rows:
                break
            
            batch_count += 1
            
            # Generate documents for this batch
            documents = []
            for row in rows:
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
                        'unit_name': row[20],
                        'resultdatetime': row[21].isoformat() if row[21] else None,
                        'referencerange': row[22],
                        'normal': row[23],
                        'bill_amount': float(row[24]) if row[24] is not None else None,
                        'cancelled': bool(row[25]) if row[25] is not None else False,
                        'indexed_at': datetime.utcnow().isoformat(),
                        'ingestion_month': '2019-12'
                    }
                }
                documents.append(doc)
            
            # Bulk index this batch
            indexed, failed = bulk_index_documents(es, documents)
            total_indexed += indexed
            total_failed += failed
            
            logger.info(f"  Batch {batch_count}: Indexed {indexed:,} documents (Total: {total_indexed:,})")
        
        cursor.close()
        
        elapsed_time = time.time() - start_time
        
        # Final summary
        print()
        print("=" * 80)
        print("TEST INGESTION COMPLETE - DECEMBER 2019")
        print("=" * 80)
        print(f"✓ Total documents indexed: {total_indexed:,}")
        print(f"✗ Total failures: {total_failed}")
        print(f"⏱  Total time: {elapsed_time:.2f} seconds ({elapsed_time/60:.2f} minutes)")
        print(f"📊 Throughput: {total_indexed/elapsed_time:.0f} docs/second")
        print("=" * 80)
        print()
        
        # Verify in Elasticsearch
        logger.info("Verifying data in Elasticsearch...")
        count_result = es.count(ES_INDEX)
        print(f"✓ Elasticsearch index '{ES_INDEX}' now contains: {count_result['count']:,} documents")
        print()
        
        if total_indexed > 0:
            print("=" * 80)
            print("✅ TEST SUCCESSFUL!")
            print("=" * 80)
            print("Next steps:")
            print("1. Verify sample data in Elasticsearch")
            print("2. If satisfied, proceed with full 73-month ingestion")
            print("3. Run: python ingest_apex_lab_monthly.py")
            print("=" * 80)
        
    except Exception as e:
        logger.error(f"✗ Test ingestion failed: {e}")
        import traceback
        traceback.print_exc()
        raise
    finally:
        if pg_conn:
            pg_conn.close()
            logger.info("PostgreSQL connection closed")


if __name__ == "__main__":
    main()
