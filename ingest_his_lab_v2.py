"""
HIS Lab Data - Full Historical Reindex Pipeline (V2)
=====================================================

Purpose:
    Production-ready ingestion script for HIS Lab results from Data Lake PostgreSQL
    into Elasticsearch index 'his_lab_v2'. This is a FULL reindex from scratch.

Strategy:
    - Month-wise batching: Process one calendar month at a time (YYYY-MM)
    - Parallel ingestion+indexing: Fetch data in chunks and immediately index
    - Resume capability: Checkpoint-based restart for fault tolerance
    - Idempotent design: Uses stable business key as _id for safe re-runs

Why HIS_Lab_V2:
    - V2 indicates this is a new index version (clean slate)
    - Allows side-by-side comparison with V1 if needed
    - Production-ready architecture with better batching strategy

Architecture:
    PostgreSQL (Data Lake) → Python (streaming) → Elasticsearch (bulk API)
    
    No intermediate storage - data flows directly from DB to ES in batches.

Author: Data Engineering Team
Date: December 2025
"""

import os
import sys
import json
import logging
import psycopg2
import psycopg2.extras
from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta
from dotenv import load_dotenv
import requests
from requests.packages.urllib3.exceptions import InsecureRequestWarning

# Disable SSL warnings for Elasticsearch
requests.packages.urllib3.disable_warnings(InsecureRequestWarning)

# ============================================================================
# CONFIGURATION
# ============================================================================

# Load environment variables from .env
load_dotenv()

# PostgreSQL Configuration (Data Lake)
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

# Index Configuration
INDEX_NAME = 'his_lab_v2'  # V2 indicates new index version
SQL_FILE = 'HIS_DataLake_Lab_FINAL.sql'  # Source query with all joins
CHECKPOINT_FILE = 'his_lab_v2_checkpoint.json'  # Resume state file

# Batching Configuration
FETCH_BATCH_SIZE = 5000      # Rows to fetch from PostgreSQL per chunk
BULK_INDEX_SIZE = 500        # Documents per Elasticsearch bulk request
DATE_COLUMN = 'billed_datetime'  # Column used for month-wise filtering

# Date Range for Full Reindex
START_YEAR = 2023
START_MONTH = 8
END_YEAR = 2025
END_MONTH = 12

# ============================================================================
# LOGGING SETUP
# ============================================================================

log_filename = f'his_lab_v2_ingestion_{datetime.now().strftime("%Y%m%d_%H%M%S")}.log'
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_filename, encoding='utf-8'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)


# ============================================================================
# CHECKPOINT MANAGEMENT (Resume Capability)
# ============================================================================

def load_checkpoint():
    """
    Load the last successfully completed month from checkpoint file.
    Returns: (year, month) tuple or None if no checkpoint exists
    """
    try:
        if os.path.exists(CHECKPOINT_FILE):
            with open(CHECKPOINT_FILE, 'r') as f:
                data = json.load(f)
                logger.info(f"📌 Checkpoint loaded: {data['last_completed_month']}")
                year, month = data['last_completed_month'].split('-')
                return int(year), int(month)
    except Exception as e:
        logger.warning(f"Could not load checkpoint: {e}")
    return None


def save_checkpoint(year, month, doc_count):
    """
    Save checkpoint after successfully completing a month.
    Allows resume from next month if script is interrupted.
    """
    try:
        checkpoint_data = {
            'last_completed_month': f"{year}-{month:02d}",
            'completed_at': datetime.now().isoformat(),
            'documents_indexed': doc_count
        }
        with open(CHECKPOINT_FILE, 'w') as f:
            json.dump(checkpoint_data, f, indent=2)
        logger.info(f"✅ Checkpoint saved: {year}-{month:02d}")
    except Exception as e:
        logger.error(f"Failed to save checkpoint: {e}")


def reset_checkpoint():
    """Remove checkpoint file to start fresh."""
    try:
        if os.path.exists(CHECKPOINT_FILE):
            os.remove(CHECKPOINT_FILE)
            logger.info("🔄 Checkpoint reset - starting from scratch")
    except Exception as e:
        logger.warning(f"Could not reset checkpoint: {e}")


# ============================================================================
# SQL QUERY MANAGEMENT
# ============================================================================

def load_sql_query():
    """
    Load the HIS Lab query from SQL file.
    This query contains all necessary joins and data transformations.
    """
    try:
        sql_path = os.path.join(os.path.dirname(__file__), 'sql', SQL_FILE)
        if not os.path.exists(sql_path):
            # Try current directory
            sql_path = os.path.join(os.path.dirname(__file__), SQL_FILE)
        
        with open(sql_path, 'r', encoding='utf-8') as f:
            base_query = f.read()
        
        logger.info(f"✅ SQL query loaded from: {SQL_FILE}")
        return base_query
    except Exception as e:
        logger.error(f"Failed to load SQL file: {e}")
        raise


def build_month_query(base_query, year, month):
    """
    Wrap the base query with month-wise filter.
    
    Strategy:
        - Add WHERE clause to filter by month
        - Use date range: [YYYY-MM-01, YYYY-MM+1-01)
        - This ensures clean month boundaries
    
    Args:
        base_query: The full HIS Lab SQL query
        year: Target year (e.g., 2019)
        month: Target month (1-12)
    
    Returns:
        Modified query with month filter as a subquery
    """
    # Calculate month boundaries
    start_date = f"{year}-{month:02d}-01"
    
    if month == 12:
        end_date = f"{year + 1}-01-01"
    else:
        end_date = f"{year}-{month + 1:02d}-01"
    
    # Wrap base query with month filter
    month_query = f"""
    SELECT * FROM (
        {base_query}
    ) AS lab_data
    WHERE {DATE_COLUMN} >= '{start_date}'
      AND {DATE_COLUMN} < '{end_date}'
    ORDER BY {DATE_COLUMN}
    """
    
    return month_query


# ============================================================================
# ELASTICSEARCH OPERATIONS
# ============================================================================

def check_index_exists():
    """Check if target index already exists in Elasticsearch."""
    try:
        response = requests.head(
            f"{ES_CONFIG['host']}/{INDEX_NAME}",
            auth=(ES_CONFIG['username'], ES_CONFIG['password']),
            verify=False,
            timeout=10
        )
        return response.status_code == 200
    except Exception as e:
        logger.warning(f"Could not check index existence: {e}")
        return False


def create_index():
    """
    Create the his_lab_v2 index with optimized settings.
    
    Settings:
        - 1 replica for production safety
        - 30s refresh interval for better bulk performance
        - Dynamic mapping enabled (Elasticsearch infers field types)
    """
    if check_index_exists():
        logger.info(f"ℹ️  Index '{INDEX_NAME}' already exists")
        return
    
    try:
        settings = {
            "settings": {
                "number_of_shards": 1,
                "number_of_replicas": 1,
                "refresh_interval": "30s",
                "index": {
                    "max_result_window": 10000
                }
            },
            "mappings": {
                "dynamic": "true",
                "properties": {
                    "uhid": {"type": "keyword"},
                    "patient_name": {"type": "text"},
                    "billed_datetime": {"type": "date"},
                    "result_datetime": {"type": "date"},
                    "item_name": {"type": "keyword"},
                    "parameter_name": {"type": "keyword"},
                    "result": {"type": "text"},
                    "episode_type": {"type": "keyword"}
                }
            }
        }
        
        response = requests.put(
            f"{ES_CONFIG['host']}/{INDEX_NAME}",
            json=settings,
            auth=(ES_CONFIG['username'], ES_CONFIG['password']),
            verify=False,
            timeout=30
        )
        
        if response.status_code in (200, 201):
            logger.info(f"✅ Index '{INDEX_NAME}' created successfully")
        else:
            logger.error(f"Failed to create index: {response.text}")
            
    except Exception as e:
        logger.error(f"Error creating index: {e}")


def generate_document_id(record):
    """
    Generate a stable, unique ID for each document.
    
    Strategy:
        Combine multiple fields to create a business key:
        - UHID (patient identifier)
        - Item ID (test/service identifier)
        - Parameter ID (specific test parameter)
        - Billed datetime (timestamp of order)
    
    This ensures:
        - Idempotent indexing (re-runs won't create duplicates)
        - Same record always gets same _id
        - Natural deduplication
    
    Returns:
        Hash string suitable as Elasticsearch _id
    """
    import hashlib
    
    # Create composite key from stable fields
    key_parts = [
        str(record.get('uhid', '')),
        str(record.get('item_id', '')),
        str(record.get('parameter_id', '')),
        str(record.get('billed_datetime', ''))
    ]
    
    composite_key = '|'.join(key_parts)
    
    # Hash to create fixed-length ID
    doc_id = hashlib.sha256(composite_key.encode()).hexdigest()
    
    return doc_id


def fix_datetime_format(doc):
    """
    Convert PostgreSQL datetime strings to ISO 8601 format for Elasticsearch.
    
    PostgreSQL format: '2023-08-01 07:12:42.370000'
    ES required format: '2023-08-01T07:12:42.370'
    
    Args:
        doc: Document dictionary
    
    Returns:
        Modified document with fixed datetime fields
    """
    # List of datetime fields to convert
    datetime_fields = ['billed_datetime', 'ResultDatetime']
    
    for field in datetime_fields:
        if field in doc and doc[field]:
            # Convert space to T and remove trailing zeros after microseconds
            # '2023-08-01 07:12:42.370000' -> '2023-08-01T07:12:42.370'
            dt_str = str(doc[field])
            dt_str = dt_str.replace(' ', 'T')
            # Remove trailing zeros but keep at least 3 digits for milliseconds
            if '.' in dt_str:
                before_dot, after_dot = dt_str.split('.')
                # Keep only first 3 digits after decimal (milliseconds)
                after_dot = after_dot[:3].rstrip('0') or '0'
                dt_str = f"{before_dot}.{after_dot}"
            doc[field] = dt_str
    
    return doc


def bulk_index_documents(documents):
    """
    Index a batch of documents to Elasticsearch using Bulk API.
    
    Bulk API format:
        { "index": { "_index": "his_lab_v2", "_id": "..." } }
        { ...document... }
        { "index": { "_index": "his_lab_v2", "_id": "..." } }
        { ...document... }
    
    Args:
        documents: List of dictionaries (lab test records)
    
    Returns:
        (success_count, error_count) tuple
    """
    if not documents:
        return 0, 0
    
    try:
        # Build bulk request body
        bulk_body = []
        for doc in documents:
            # Fix datetime formatting for Elasticsearch
            doc = fix_datetime_format(doc)
            
            # Generate stable _id for idempotency
            doc_id = generate_document_id(doc)
            
            # Index action
            bulk_body.append(json.dumps({"index": {"_index": INDEX_NAME, "_id": doc_id}}))
            
            # Document data
            bulk_body.append(json.dumps(doc, default=str))
        
        bulk_data = '\n'.join(bulk_body) + '\n'
        
        # Send bulk request
        response = requests.post(
            f"{ES_CONFIG['host']}/_bulk",
            data=bulk_data,
            headers={'Content-Type': 'application/x-ndjson'},
            auth=(ES_CONFIG['username'], ES_CONFIG['password']),
            verify=False,
            timeout=60
        )
        
        if response.status_code == 200:
            result = response.json()
            errors = result.get('errors', False)
            
            if not errors:
                return len(documents), 0
            else:
                # Count individual errors
                error_count = sum(1 for item in result.get('items', []) 
                                if 'error' in item.get('index', {}))
                success_count = len(documents) - error_count
                
                logger.warning(f"⚠️  Bulk indexing had {error_count} errors")
                return success_count, error_count
        else:
            logger.error(f"Bulk index failed: {response.status_code} - {response.text[:200]}")
            return 0, len(documents)
            
    except Exception as e:
        logger.error(f"Exception during bulk indexing: {e}")
        return 0, len(documents)


# ============================================================================
# POSTGRESQL DATA FETCHING
# ============================================================================

def process_month_data(conn, year, month, base_query):
    """
    Process one month of data: Fetch from PostgreSQL and index to Elasticsearch.
    
    Strategy:
        1. Create server-side cursor (named cursor in psycopg2)
        2. Fetch data in chunks (FETCH_BATCH_SIZE rows)
        3. For each chunk:
           - Convert to JSON-serializable format
           - Batch into smaller groups (BULK_INDEX_SIZE)
           - Index each group to Elasticsearch
        4. Track progress and handle errors
    
    Server-side cursor benefits:
        - Low memory footprint (doesn't load all data at once)
        - Efficient for large result sets
        - Natural streaming from database to Elasticsearch
    
    Args:
        conn: PostgreSQL connection
        year: Target year
        month: Target month
        base_query: HIS Lab SQL query template
    
    Returns:
        Total documents indexed for this month
    """
    month_str = f"{year}-{month:02d}"
    logger.info(f"")
    logger.info(f"{'='*80}")
    logger.info(f"Processing Month: {month_str}")
    logger.info(f"{'='*80}")
    
    # Build month-specific query
    month_query = build_month_query(base_query, year, month)
    
    total_indexed = 0
    total_errors = 0
    batch_number = 0
    
    try:
        # Create server-side cursor (named cursor)
        # This streams results from database without loading everything into memory
        cursor_name = f"his_lab_{year}_{month:02d}"
        cursor = conn.cursor(
            name=cursor_name,
            cursor_factory=psycopg2.extras.RealDictCursor
        )
        
        # Set fetch size for cursor
        cursor.itersize = FETCH_BATCH_SIZE
        
        logger.info(f"⏳ Executing query for {month_str}...")
        cursor.execute(month_query)
        logger.info(f"✅ Query executed - streaming results...")
        
        # Process data in chunks
        while True:
            # Fetch next batch from cursor
            rows = cursor.fetchmany(FETCH_BATCH_SIZE)
            
            if not rows:
                break  # No more data
            
            batch_number += 1
            logger.info(f"   📦 Batch {batch_number}: Fetched {len(rows)} rows")
            
            # Convert rows to list of dicts
            documents = [dict(row) for row in rows]
            
            # Index in smaller chunks for better Bulk API performance
            for i in range(0, len(documents), BULK_INDEX_SIZE):
                chunk = documents[i:i + BULK_INDEX_SIZE]
                success, errors = bulk_index_documents(chunk)
                
                total_indexed += success
                total_errors += errors
                
                if errors > 0:
                    logger.warning(f"   ⚠️  {errors} errors in chunk")
            
            # Progress update
            if batch_number % 10 == 0:
                logger.info(f"   ✓ Progress: {total_indexed:,} documents indexed so far")
        
        # Close cursor
        cursor.close()
        
        logger.info(f"")
        logger.info(f"✅ Month {month_str} Complete:")
        logger.info(f"   • Total Indexed: {total_indexed:,}")
        logger.info(f"   • Total Errors:  {total_errors:,}")
        total_processed = total_indexed + total_errors
        if total_processed > 0:
            logger.info(f"   • Success Rate:  {(total_indexed/total_processed*100):.1f}%")
        else:
            logger.info(f"   • Success Rate:  N/A (no records found for this month)")
        
        return total_indexed
        
    except Exception as e:
        logger.error(f"❌ Error processing month {month_str}: {e}")
        raise


# ============================================================================
# MAIN ORCHESTRATION
# ============================================================================

def generate_month_range(start_year, start_month, end_year, end_month):
    """
    Generate list of (year, month) tuples for the date range.
    Used to process data chronologically month by month.
    """
    months = []
    current = datetime(start_year, start_month, 1)
    end = datetime(end_year, end_month, 1)
    
    while current <= end:
        months.append((current.year, current.month))
        current += relativedelta(months=1)
    
    return months


def main():
    """
    Main orchestration function.
    
    Flow:
        1. Load SQL query from file
        2. Create ES index if needed
        3. Check for checkpoint (resume capability)
        4. Generate month range to process
        5. For each month:
           - Connect to PostgreSQL
           - Fetch and index data in streaming fashion
           - Save checkpoint on success
        6. Generate final summary
    """
    start_time = datetime.now()
    
    logger.info("=" * 80)
    logger.info("HIS LAB DATA - FULL REINDEX PIPELINE (V2)")
    logger.info("=" * 80)
    logger.info(f"Date Range: {START_YEAR}-{START_MONTH:02d} to {END_YEAR}-{END_MONTH:02d}")
    logger.info(f"Target Index: {INDEX_NAME}")
    logger.info(f"Strategy: Month-wise batching with streaming ingestion")
    logger.info(f"Started at: {start_time.strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info("=" * 80)
    logger.info("")
    
    # Load SQL query
    try:
        base_query = load_sql_query()
    except Exception as e:
        logger.error(f"Cannot proceed without SQL query. Exiting.")
        return 1
    
    # Create index
    create_index()
    
    # Check for checkpoint (resume capability)
    checkpoint = load_checkpoint()
    
    # Generate month range
    all_months = generate_month_range(START_YEAR, START_MONTH, END_YEAR, END_MONTH)
    
    # Filter months based on checkpoint
    if checkpoint:
        checkpoint_year, checkpoint_month = checkpoint
        months_to_process = [
            (y, m) for (y, m) in all_months
            if (y > checkpoint_year) or (y == checkpoint_year and m > checkpoint_month)
        ]
        logger.info(f"📌 Resuming from {checkpoint_year}-{checkpoint_month:02d}")
        logger.info(f"📋 Remaining months: {len(months_to_process)}")
    else:
        months_to_process = all_months
        logger.info(f"📋 Total months to process: {len(months_to_process)}")
    
    if not months_to_process:
        logger.info("✅ All months already processed!")
        return 0
    
    logger.info("")
    
    # Connect to PostgreSQL
    try:
        logger.info("🔌 Connecting to PostgreSQL Data Lake...")
        conn = psycopg2.connect(**POSTGRES_CONFIG)
        conn.set_session(readonly=True)  # Read-only for safety
        logger.info("✅ Connected to PostgreSQL")
        logger.info("")
    except Exception as e:
        logger.error(f"❌ Failed to connect to PostgreSQL: {e}")
        return 1
    
    # Track overall progress
    successful_months = []
    failed_months = []
    total_documents = 0
    
    try:
        # Process each month
        for idx, (year, month) in enumerate(months_to_process, 1):
            month_str = f"{year}-{month:02d}"
            
            logger.info(f"[{idx}/{len(months_to_process)}] Processing {month_str}...")
            
            try:
                doc_count = process_month_data(conn, year, month, base_query)
                
                # Save checkpoint after successful month
                save_checkpoint(year, month, doc_count)
                
                successful_months.append((year, month))
                total_documents += doc_count
                
                logger.info(f"✅ Month {month_str} completed successfully")
                
            except Exception as e:
                logger.error(f"❌ Month {month_str} failed: {e}")
                failed_months.append((year, month))
                
                # Continue with next month or stop?
                # For production, typically continue to process remaining months
                logger.info("⏭️  Continuing with next month...")
            
            logger.info("")
        
    finally:
        conn.close()
        logger.info("🔌 PostgreSQL connection closed")
    
    # Final summary
    end_time = datetime.now()
    duration = (end_time - start_time).total_seconds()
    
    logger.info("")
    logger.info("=" * 80)
    logger.info("INGESTION COMPLETE - FINAL SUMMARY")
    logger.info("=" * 80)
    logger.info(f"Total Months Processed:  {len(months_to_process)}")
    logger.info(f"Successful:              {len(successful_months)}")
    logger.info(f"Failed:                  {len(failed_months)}")
    logger.info(f"Total Documents Indexed: {total_documents:,}")
    logger.info("")
    logger.info(f"Duration: {duration:.0f} seconds ({duration/60:.1f} minutes)")
    logger.info(f"Start:    {start_time.strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info(f"End:      {end_time.strftime('%Y-%m-%d %H:%M:%S')}")
    
    if failed_months:
        logger.info("")
        logger.info("❌ Failed Months:")
        for year, month in failed_months:
            logger.info(f"   - {year}-{month:02d}")
    
    logger.info("=" * 80)
    
    return 0 if not failed_months else 1


# ============================================================================
# ENTRY POINT
# ============================================================================

if __name__ == '__main__':
    try:
        exit_code = main()
        sys.exit(exit_code)
    except KeyboardInterrupt:
        logger.warning("\n⚠️  Ingestion interrupted by user")
        logger.info("💾 Checkpoint saved - you can resume later")
        sys.exit(1)
    except Exception as e:
        logger.error(f"❌ Fatal error: {e}", exc_info=True)
        sys.exit(1)
