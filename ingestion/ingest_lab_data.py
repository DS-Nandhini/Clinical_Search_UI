"""
Data Ingestion Script: PostgreSQL to Elasticsearch
Fetches lab results from PostgreSQL Data Lake and indexes them in Elasticsearch
Uses SQL query from HIS_DataLake_Lab_FINAL.sql
"""

import os
import psycopg2
from elasticsearch import Elasticsearch
from elasticsearch.helpers import bulk
from dotenv import load_dotenv
from datetime import datetime
import re
import logging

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
ES_API_KEY = os.getenv('ELASTIC_API_KEY', '')
ES_CA_CERT = os.getenv('ELASTIC_CA_CERT', '/etc/elasticsearch/certs/http_ca.crt')
ES_INDEX = 'lab-results'

# Batch size for bulk operations
BATCH_SIZE = 1000

# SQL Query file
SQL_FILE = 'HIS_DataLake_Lab_FINAL.sql'


def normalize_uhid(uhid):
    """
    Transform UHID format from "AIGG  RegistrationNo" to "AIGG.RegistrationNo"
    Handles multiple spaces and normalizes the format
    """
    if not uhid:
        return uhid
    
    # Remove extra spaces and replace with a single dot
    normalized = re.sub(r'\s+', '.', str(uhid).strip())
    return normalized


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
    """Create Elasticsearch client with API key authentication"""
    try:
        # Check if API key is provided
        if not ES_API_KEY:
            logger.warning("ELASTIC_API_KEY not found in .env, attempting basic auth")
            # Fallback to username/password if available
            es = Elasticsearch(
                [ES_HOST],
                basic_auth=(
                    os.getenv('ELASTIC_USERNAME', 'elastic'),
                    os.getenv('ELASTIC_PASSWORD', '')
                ),
                ca_certs=ES_CA_CERT if os.path.exists(ES_CA_CERT) else None,
                verify_certs=False  # Set to True in production with valid cert
            )
        else:
            es = Elasticsearch(
                [ES_HOST],
                api_key=ES_API_KEY,
                ca_certs=ES_CA_CERT if os.path.exists(ES_CA_CERT) else None,
                verify_certs=False  # Set to True in production with valid cert
            )
        
        # Test connection
        if es.ping():
            logger.info(f"Connected to Elasticsearch: {ES_HOST}")
            return es
        else:
            raise Exception("Elasticsearch ping failed")
    except Exception as e:
        logger.error(f"Failed to connect to Elasticsearch: {e}")
        raise


def create_index(es):
    """Create Elasticsearch index with proper mappings for all fields"""
    index_mapping = {
        "mappings": {
            "properties": {
                "uhid": {"type": "keyword"},
                "patient_name": {
                    "type": "text",
                    "fields": {"keyword": {"type": "keyword"}}
                },
                "age": {"type": "integer"},
                "sex": {"type": "keyword"},
                "city": {"type": "keyword"},
                "state": {"type": "keyword"},
                "mobile_no": {"type": "keyword"},
                "bill_no": {"type": "keyword"},
                "billed_datetime": {"type": "date"},
                "service_id": {"type": "integer"},
                "service_name": {"type": "keyword"},
                "department_id": {"type": "integer"},
                "department_name": {"type": "keyword"},
                "item_id": {"type": "integer"},
                "item_name": {
                    "type": "text",
                    "fields": {"keyword": {"type": "keyword"}}
                },
                "parameter_id": {"type": "integer"},
                "parameter_name": {
                    "type": "text",
                    "fields": {"keyword": {"type": "keyword"}}
                },
                "doctor_name": {
                    "type": "text",
                    "fields": {"keyword": {"type": "keyword"}}
                },
                "result": {"type": "text"},
                "unit_name": {"type": "keyword"},
                "result_datetime": {"type": "date"},
                "reference_range": {"type": "text"},
                "normal": {"type": "keyword"},
                "bill_amount": {"type": "float"},
                "cancelled": {"type": "boolean"},
                "indexed_at": {"type": "date"}
            }
        },
        "settings": {
            "number_of_shards": 1,
            "number_of_replicas": 1
        }
    }
    
    try:
        if es.indices.exists(index=ES_INDEX):
            logger.info(f"Index '{ES_INDEX}' already exists")
        else:
            es.indices.create(index=ES_INDEX, body=index_mapping)
            logger.info(f"Created index '{ES_INDEX}'")
    except Exception as e:
        logger.error(f"Error creating index: {e}")
        raise


def load_sql_query():
    """Load SQL query from file"""
    try:
        with open(SQL_FILE, 'r', encoding='utf-8') as f:
            sql_query = f.read()
        logger.info(f"Loaded SQL query from {SQL_FILE}")
        return sql_query
    except FileNotFoundError:
        logger.error(f"SQL file not found: {SQL_FILE}")
        raise
    except Exception as e:
        logger.error(f"Error reading SQL file: {e}")
        raise


def generate_documents(cursor, batch_size=BATCH_SIZE):
    """
    Generator function to yield documents in batches
    Converts PostgreSQL rows to Elasticsearch documents
    
    Column order from SQL query:
    0: uhid, 1: patient_name, 2: episode_type, 3: Age, 4: Sex, 5: p_city, 6: p_state,
    7: mobileno, 8: bill_no, 9: billed_datetime, 10: service_id, 11: service_name,
    12: department_id, 13: department_name, 14: item_id, 15: item_name,
    16: parameter_id, 17: parameter_name, 18: doctor_name, 19: Result, 20: unit_name,
    21: ResultDatetime, 22: ReferenceRange, 23: Normal, 24: bill_amount, 25: cancelled
    """
    while True:
        rows = cursor.fetchmany(batch_size)
        if not rows:
            break
        
        for row in rows:
            doc = {
                '_index': ES_INDEX,
                '_source': {
                    'uhid': normalize_uhid(row[0]),
                    'patient_name': row[1] if row[1] else None,
                    'episode_type': row[2] if row[2] else None,
                    'age': int(row[3]) if row[3] is not None else None,
                    'sex': row[4] if row[4] else None,
                    'city': row[5] if row[5] else None,
                    'state': row[6] if row[6] else None,
                    'mobile_no': row[7] if row[7] else None,
                    'bill_no': row[8] if row[8] else None,
                    'billed_datetime': row[9].isoformat() if row[9] else None,
                    'service_id': int(row[10]) if row[10] is not None else None,
                    'service_name': row[11] if row[11] else None,
                    'department_id': int(row[12]) if row[12] is not None else None,
                    'department_name': row[13] if row[13] else None,
                    'item_id': int(row[14]) if row[14] is not None else None,
                    'item_name': row[15] if row[15] else None,
                    'parameter_id': int(row[16]) if row[16] is not None else None,
                    'parameter_name': row[17] if row[17] else None,
                    'doctor_name': row[18] if row[18] else None,
                    'result': row[19] if row[19] else None,
                    'unit_name': row[20] if row[20] else None,
                    'result_datetime': row[21].isoformat() if row[21] else None,
                    'reference_range': row[22] if row[22] else None,
                    'normal': row[23] if row[23] else None,
                    'bill_amount': float(row[24]) if row[24] is not None else None,
                    'cancelled': bool(row[25]) if row[25] is not None else False,
                    'indexed_at': datetime.utcnow().isoformat()
                }
            }
            yield doc


def ingest_data():
    """
    Main ingestion function
    Fetches data from PostgreSQL and indexes to Elasticsearch
    """
    pg_conn = None
    es = None
    
    try:
        # Load SQL query
        sql_query = load_sql_query()
        
        # Connect to databases
        pg_conn = get_postgres_connection()
        es = get_elasticsearch_client()
        
        # Create index if it doesn't exist
        create_index(es)
        
        # Execute query with server-side cursor for large datasets
        cursor = pg_conn.cursor(name='lab_data_cursor')
        logger.info("Executing SQL query...")
        cursor.execute(sql_query)
        
        logger.info("Fetching data in batches...")
        
        # Bulk index documents
        total_indexed = 0
        total_failed = 0
        
        for success, info in bulk(es, generate_documents(cursor), chunk_size=BATCH_SIZE, raise_on_error=False):
            if success:
                total_indexed += 1
                if total_indexed % BATCH_SIZE == 0:
                    logger.info(f"Indexed {total_indexed} documents...")
            else:
                total_failed += 1
                logger.error(f"Failed to index document: {info}")
        
        logger.info(f"Indexing completed:")
        logger.info(f"  - Successfully indexed: {total_indexed} documents")
        logger.info(f"  - Failed: {total_failed} documents")
        logger.info(f"  - Target index: '{ES_INDEX}'")
        
        cursor.close()
        
    except Exception as e:
        logger.error(f"Error during ingestion: {e}")
        raise
    
    finally:
        if pg_conn:
            pg_conn.close()
            logger.info("PostgreSQL connection closed")
        if es:
            es.close()
            logger.info("Elasticsearch connection closed")


def main():
    """Main entry point"""
    logger.info("="*70)
    logger.info("Lab Results Data Ingestion - PostgreSQL to Elasticsearch")
    logger.info("="*70)
    logger.info(f"Source: PostgreSQL ({PG_CONFIG['host']}/{PG_CONFIG['database']})")
    logger.info(f"Target: Elasticsearch ({ES_HOST}/{ES_INDEX})")
    logger.info(f"SQL Query: {SQL_FILE}")
    logger.info(f"Batch Size: {BATCH_SIZE}")
    logger.info("="*70)
    
    try:
        ingest_data()
        logger.info("="*70)
        logger.info("Data ingestion completed successfully!")
        logger.info("="*70)
    except Exception as e:
        logger.error("="*70)
        logger.error(f"Data ingestion failed: {e}")
        logger.error("="*70)
        exit(1)


if __name__ == "__main__":
    main()
