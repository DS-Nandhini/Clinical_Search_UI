"""
Patient Mapping Data - Apex ↔ HIS UHID Mapping
===============================================

Purpose:
    Ingest patient_mapping_apex_his table into Elasticsearch.
    This table maps Apex UHIDs to HIS UHIDs for cross-system patient identification.

Index: patient_mapping_apex_his
"""

import os
import sys
import json
import logging
import psycopg2
import psycopg2.extras
from datetime import datetime
from dotenv import load_dotenv
import requests
from requests.packages.urllib3.exceptions import InsecureRequestWarning
import time
import signal

# Disable SSL warnings
requests.packages.urllib3.disable_warnings(InsecureRequestWarning)

# Global flag for graceful shutdown
shutdown_flag = False

def signal_handler(signum, frame):
    """Handle Ctrl+C gracefully"""
    global shutdown_flag
    logger.warning("\n⚠️  Shutdown signal received. Finishing current batch...")
    shutdown_flag = True

signal.signal(signal.SIGINT, signal_handler)
signal.signal(signal.SIGTERM, signal_handler)

# Load environment variables
load_dotenv()

# PostgreSQL Configuration
POSTGRES_CONFIG = {
    'host': os.getenv('POSTGRES_HOST', '10.10.100.41'),
    'port': int(os.getenv('POSTGRES_PORT', '5432')),
    'database': os.getenv('POSTGRES_DATABASE', 'postgres'),
    'user': os.getenv('POSTGRES_USER', 'postgres'),
    'password': os.getenv('POSTGRES_PASSWORD', 'Aigh@123')
}

# Elasticsearch Configuration
ES_CONFIG = {
    'host': os.getenv('ELASTIC_HOST', 'https://172.17.88.216:9200'),
    'username': os.getenv('ELASTIC_USERNAME', 'elastic'),
    'password': os.getenv('ELASTIC_PASSWORD', 'UCEpPvPbuUrm*SjP2+4U')
}

INDEX_NAME = 'patient_mapping_apex_his'
BATCH_SIZE = 1000
CHECKPOINT_FILE = 'patient_mapping_checkpoint.json'
MAX_RETRIES = 3
RETRY_DELAY = 5  # seconds

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('patient_mapping_ingestion.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)


def save_checkpoint(last_id, total_indexed):
    """Save progress checkpoint"""
    checkpoint = {
        'last_id': last_id,
        'total_indexed': total_indexed,
        'timestamp': datetime.utcnow().isoformat()
    }
    with open(CHECKPOINT_FILE, 'w') as f:
        json.dump(checkpoint, f, indent=2)
    logger.debug(f"Checkpoint saved: ID={last_id}, Indexed={total_indexed}")


def load_checkpoint():
    """Load progress checkpoint"""
    if os.path.exists(CHECKPOINT_FILE):
        with open(CHECKPOINT_FILE, 'r') as f:
            checkpoint = json.load(f)
        logger.info(f"Resuming from checkpoint: ID={checkpoint['last_id']}, Previous={checkpoint['total_indexed']}")
        return checkpoint
    return None


def clear_checkpoint():
    """Clear checkpoint file"""
    if os.path.exists(CHECKPOINT_FILE):
        os.remove(CHECKPOINT_FILE)
        logger.info("Checkpoint cleared")


def create_es_index():
    """Create Elasticsearch index with mapping"""
    mapping = {
        "mappings": {
            "properties": {
                "his_uhid": {"type": "keyword"},
                "apex_uhid": {"type": "keyword"},
                "ingestion_timestamp": {"type": "date"}
            }
        }
    }
    
    url = f"{ES_CONFIG['host']}/{INDEX_NAME}"
    
    # Delete if exists
    try:
        response = requests.delete(
            url,
            auth=(ES_CONFIG['username'], ES_CONFIG['password']),
            verify=False
        )
        if response.status_code == 200:
            logger.info(f"Deleted existing index: {INDEX_NAME}")
    except:
        pass
    
    # Create new index
    response = requests.put(
        url,
        json=mapping,
        auth=(ES_CONFIG['username'], ES_CONFIG['password']),
        verify=False
    )
    
    if response.status_code == 200:
        logger.info(f"✅ Created index: {INDEX_NAME}")
    else:
        logger.error(f"❌ Failed to create index: {response.text}")
        sys.exit(1)


def bulk_index_to_es(documents):
    """Bulk index documents to Elasticsearch with retry logic"""
    if not documents:
        return 0
    
    # Build NDJSON bulk request
    bulk_data = []
    for doc in documents:
        # Index action - use composite key
        doc_id = f"{doc.get('his_uhid', 'NA')}_{doc.get('apex_uhid', 'NA')}"
        action = {
            "index": {
                "_index": INDEX_NAME,
                "_id": doc_id
            }
        }
        bulk_data.append(json.dumps(action))
        bulk_data.append(json.dumps(doc))
    
    ndjson_data = '\n'.join(bulk_data) + '\n'
    
    # Retry logic
    for attempt in range(MAX_RETRIES):
        try:
            url = f"{ES_CONFIG['host']}/_bulk"
            headers = {'Content-Type': 'application/x-ndjson'}
            
            response = requests.post(
                url,
                data=ndjson_data.encode('utf-8'),
                headers=headers,
                auth=(ES_CONFIG['username'], ES_CONFIG['password']),
                verify=False,
                timeout=60
            )
            
            if response.status_code == 200:
                result = response.json()
                
                # Count successes
                indexed = 0
                if 'items' in result:
                    for item in result['items']:
                        if 'index' in item and item['index'].get('status') in [200, 201]:
                            indexed += 1
                
                return indexed
            else:
                logger.warning(f"Bulk index attempt {attempt+1} failed: {response.status_code}")
                if attempt < MAX_RETRIES - 1:
                    time.sleep(RETRY_DELAY)
                    
        except Exception as e:
            logger.error(f"Bulk index attempt {attempt+1} error: {e}")
            if attempt < MAX_RETRIES - 1:
                time.sleep(RETRY_DELAY)
    
    logger.error(f"Failed to index batch after {MAX_RETRIES} attempts")
    return 0


def ingest_patient_mapping():
    """Main ingestion function with checkpoint/resume capability"""
    global shutdown_flag
    
    logger.info("="*70)
    logger.info("PATIENT MAPPING INGESTION - Apex <-> HIS")
    logger.info("="*70)
    
    # Check for resume
    checkpoint = load_checkpoint()
    resume_from_id = checkpoint['last_id'] if checkpoint else 0
    previous_indexed = checkpoint['total_indexed'] if checkpoint else 0
    
    if checkpoint:
        logger.info(f"RESUMING from previous run (Last ID: {resume_from_id}, Previously indexed: {previous_indexed})")
        user_input = input("\nPress ENTER to resume, or 'n' to start fresh: ").strip().lower()
        if user_input == 'n':
            logger.info("Starting fresh ingestion...")
            resume_from_id = 0
            previous_indexed = 0
            clear_checkpoint()
            # Recreate index
            logger.info("\nStep 1: Creating Elasticsearch index...")
            create_es_index()
        else:
            logger.info("Resuming from checkpoint...")
    else:
        # Step 1: Create ES index
        logger.info("\nStep 1: Creating Elasticsearch index...")
        create_es_index()
    
    # Step 2: Connect to PostgreSQL
    logger.info("\nStep 2: Connecting to PostgreSQL...")
    try:
        conn = psycopg2.connect(**POSTGRES_CONFIG)
        cursor = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        logger.info("Connected to PostgreSQL")
    except Exception as e:
        logger.error(f"PostgreSQL connection failed: {e}")
        sys.exit(1)
    
    # Step 3: Count total records
    logger.info("\nStep 3: Counting records...")
    count_query = "SELECT COUNT(*) as count FROM patient_mapping_apex_his WHERE his_reg_no IS NOT NULL AND apex_regno IS NOT NULL"
    if resume_from_id > 0:
        count_query += f" AND id > {resume_from_id}"
    
    cursor.execute(count_query)
    remaining_count = cursor.fetchone()['count']
    
    if resume_from_id > 0:
        logger.info(f"Remaining records to ingest: {remaining_count:,} (Already processed: {previous_indexed:,})")
    else:
        logger.info(f"Total records to ingest: {remaining_count:,}")
    
    if remaining_count == 0:
        logger.warning("No records to process!")
        cursor.close()
        conn.close()
        return
    
    # Step 4: Ingest data in batches with checkpoint
    logger.info(f"\nStep 4: Ingesting data (batch size: {BATCH_SIZE})...")
    logger.info("Progress will be saved after each batch. Safe to interrupt.")
    
    query = """
        SELECT 
            id,
            his_reg_no as his_uhid,
            apex_regno as apex_uhid,
            his_patientname,
            apex_patient_name
        FROM patient_mapping_apex_his
        WHERE his_reg_no IS NOT NULL 
          AND apex_regno IS NOT NULL
          AND id > %s
        ORDER BY id
    """
    
    cursor.execute(query, (resume_from_id,))
    
    total_indexed = previous_indexed
    batch = []
    last_processed_id = resume_from_id
    batch_count = 0
    
    logger.info(f"Starting ingestion... (Ctrl+C to pause safely)")
    
    while not shutdown_flag:
        rows = cursor.fetchmany(BATCH_SIZE)
        if not rows:
            break
        
        # Prepare documents
        for row in rows:
            last_processed_id = row['id']
            doc = {
                'his_uhid': row['his_uhid'].strip() if row['his_uhid'] else None,
                'apex_uhid': row['apex_uhid'].strip() if row['apex_uhid'] else None,
                'his_patient_name': row['his_patientname'].strip() if row['his_patientname'] else None,
                'apex_patient_name': row['apex_patient_name'].strip() if row['apex_patient_name'] else None,
                'ingestion_timestamp': datetime.utcnow().isoformat()
            }
            batch.append(doc)
        
        # Index batch
        if len(batch) >= BATCH_SIZE or (not rows and batch):
            indexed = bulk_index_to_es(batch)
            total_indexed += indexed
            batch_count += 1
            
            # Save checkpoint after each batch
            save_checkpoint(last_processed_id, total_indexed)
            
            # Progress update
            progress_pct = (total_indexed / (remaining_count + previous_indexed)) * 100 if remaining_count > 0 else 100
            logger.info(f"Batch {batch_count}: Indexed {total_indexed:,} total ({progress_pct:.1f}%) | Last ID: {last_processed_id}")
            
            batch = []
            
            if shutdown_flag:
                logger.warning("\nShutdown requested. Progress saved. Run again to resume.")
                break
    
    # Index remaining (if any)
    if batch and not shutdown_flag:
        indexed = bulk_index_to_es(batch)
        total_indexed += indexed
        save_checkpoint(last_processed_id, total_indexed)
    
    cursor.close()
    conn.close()
    
    if shutdown_flag:
        logger.info("\n" + "="*70)
        logger.info("INGESTION PAUSED - Progress Saved")
        logger.info("="*70)
        logger.info(f"Records indexed so far: {total_indexed:,}")
        logger.info(f"Last processed ID: {last_processed_id}")
        logger.info("\nRun the script again to resume from this point.")
        logger.info("="*70)
        return
    
    # Clear checkpoint on successful completion
    clear_checkpoint()
    
    # Summary
    logger.info("\n" + "="*70)
    logger.info("INGESTION COMPLETE!")
    logger.info("="*70)
    logger.info(f"Total records indexed: {total_indexed:,}")
    logger.info(f"Index name: {INDEX_NAME}")
    logger.info("="*70)
    
    # Verify index
    logger.info("\nVerifying index...")
    url = f"{ES_CONFIG['host']}/{INDEX_NAME}/_count"
    response = requests.get(
        url,
        auth=(ES_CONFIG['username'], ES_CONFIG['password']),
        verify=False
    )
    
    if response.status_code == 200:
        es_count = response.json()['count']
        logger.info(f"Elasticsearch count: {es_count:,}")
        
        if es_count == total_indexed:
            logger.info("Count matches! Ingestion successful!")
        else:
            logger.warning(f"Count mismatch: Expected={total_indexed:,}, ES={es_count:,}")
    
    logger.info("\nPatient mapping ingestion completed successfully!")


if __name__ == '__main__':
    try:
        ingest_patient_mapping()
    except KeyboardInterrupt:
        logger.warning("\n⚠️  Ingestion interrupted by user")
        sys.exit(1)
    except Exception as e:
        logger.error(f"\n❌ Fatal error: {e}", exc_info=True)
        sys.exit(1)
