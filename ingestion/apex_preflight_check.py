"""
Pre-flight Check for Apex Lab Ingestion
Tests all connections and configurations before running full ingestion
"""

import os
import psycopg2
from elasticsearch import Elasticsearch
from dotenv import load_dotenv
from datetime import datetime

# Load environment variables
load_dotenv()

# PostgreSQL Configuration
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


def print_header(text):
    """Print section header"""
    print("\n" + "=" * 80)
    print(text)
    print("=" * 80)


def test_postgres_connection():
    """Test PostgreSQL connection and query"""
    print_header("1. Testing PostgreSQL Connection")
    
    try:
        print(f"Host: {PG_CONFIG['host']}:{PG_CONFIG['port']}")
        print(f"Database: {PG_CONFIG['database']}")
        print(f"User: {PG_CONFIG['user']}")
        
        # Connect
        conn = psycopg2.connect(**PG_CONFIG)
        print("✓ Connection successful")
        
        # Test query
        cursor = conn.cursor()
        cursor.execute("SELECT version();")
        version = cursor.fetchone()[0]
        print(f"✓ PostgreSQL Version: {version[:50]}...")
        
        # Check if Apex tables exist
        cursor.execute("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_name LIKE 'Apex_%' OR table_name LIKE 'apex_%'
            LIMIT 5
        """)
        tables = cursor.fetchall()
        print(f"✓ Found {len(tables)} Apex tables:")
        for table in tables:
            print(f"  - {table[0]}")
        
        # Test sample query
        test_query = """
        SELECT COUNT(*) 
        FROM "Apex_ServiceRqstHeader" srh
        WHERE srh."ServiceRqstDate" >= '2019-12-01 00:00:00'
          AND srh."ServiceRqstDate" < '2020-01-01 00:00:00'
        """
        cursor.execute(test_query)
        count = cursor.fetchone()[0]
        print(f"✓ Sample query (Dec 2019): {count:,} records")
        
        cursor.close()
        conn.close()
        
        return True
        
    except Exception as e:
        print(f"✗ PostgreSQL Error: {e}")
        return False


def test_elasticsearch_connection():
    """Test Elasticsearch connection"""
    print_header("2. Testing Elasticsearch Connection")
    
    try:
        print(f"Host: {ES_HOST}")
        print(f"User: {ES_USERNAME}")
        print(f"Index: {ES_INDEX}")
        
        # Connect
        es = Elasticsearch(
            [ES_HOST],
            basic_auth=(ES_USERNAME, ES_PASSWORD),
            verify_certs=False,
            ssl_show_warn=False
        )
        
        # Ping
        if es.ping():
            print("✓ Connection successful")
        else:
            print("✗ Ping failed")
            return False
        
        # Cluster health
        health = es.cluster.health()
        print(f"✓ Cluster status: {health['status']}")
        print(f"✓ Cluster name: {health['cluster_name']}")
        
        # Check if index exists
        if es.indices.exists(index=ES_INDEX):
            print(f"✓ Index '{ES_INDEX}' exists")
            count = es.count(index=ES_INDEX)
            print(f"✓ Current document count: {count['count']:,}")
        else:
            print(f"⚠ Index '{ES_INDEX}' does not exist (will be created)")
        
        return True
        
    except Exception as e:
        print(f"✗ Elasticsearch Error: {e}")
        return False


def test_apex_query():
    """Test full Apex query with small date range"""
    print_header("3. Testing Apex Query")
    
    try:
        conn = psycopg2.connect(**PG_CONFIG)
        cursor = conn.cursor()
        
        # Test query for one day
        test_query = """
SELECT DISTINCT ON (
    srh."PatientCode",
    srh."ServiceRqstNumber",
    sh."ServiceCode",
    lrr."LabParamCode",
    lrr."LabParamFinalResult"
)
    srh."PatientCode" AS uhid,
    srh."PatientName" AS patient_name,
    srh."ServiceRqstNumber" AS bill_no,
    sh."ServiceCode" AS service_id,
    lph."LabParamCode" AS parameter_id,
    lrr."LabParamFinalResult" AS result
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
WHERE srh."ServiceRqstDate" >= '2019-12-01 00:00:00'
  AND srh."ServiceRqstDate" < '2019-12-02 00:00:00'
ORDER BY 
    srh."PatientCode",
    srh."ServiceRqstNumber",
    sh."ServiceCode",
    lrr."LabParamCode",
    lrr."LabParamFinalResult"
LIMIT 5;
"""
        
        print("Executing test query (1 day, LIMIT 5)...")
        cursor.execute(test_query)
        rows = cursor.fetchall()
        
        print(f"✓ Query successful, fetched {len(rows)} sample records")
        
        if rows:
            print("\n✓ Sample record:")
            print(f"  UHID: {rows[0][0]}")
            print(f"  Patient: {rows[0][1]}")
            print(f"  Bill No: {rows[0][2]}")
            print(f"  Service ID: {rows[0][3]}")
            print(f"  Parameter: {rows[0][4]}")
            print(f"  Result: {rows[0][5]}")
        
        cursor.close()
        conn.close()
        
        return True
        
    except Exception as e:
        print(f"✗ Query Error: {e}")
        return False


def check_configuration():
    """Check configuration settings"""
    print_header("4. Checking Configuration")
    
    print("Reading ingest_apex_lab_monthly.py...")
    
    try:
        with open('ingest_apex_lab_monthly.py', 'r') as f:
            content = f.read()
            
        # Check for configuration values
        if 'START_YEAR = 2019' in content:
            print("✓ START_YEAR: 2019")
        if 'START_MONTH = 12' in content:
            print("✓ START_MONTH: 12")
        if 'END_YEAR = 2025' in content:
            print("✓ END_YEAR: 2025")
        if 'END_MONTH = 12' in content:
            print("✓ END_MONTH: 12")
        if 'BATCH_SIZE = 500' in content:
            print("✓ BATCH_SIZE: 500")
        
        # Calculate months
        from datetime import datetime
        start = datetime(2019, 12, 1)
        end = datetime(2025, 12, 1)
        months = (end.year - start.year) * 12 + (end.month - start.month) + 1
        print(f"✓ Total months to process: {months}")
        
        return True
        
    except Exception as e:
        print(f"✗ Configuration Error: {e}")
        return False


def main():
    """Run all pre-flight checks"""
    print("=" * 80)
    print("APEX LAB INGESTION - PRE-FLIGHT CHECK")
    print("=" * 80)
    print(f"Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    results = []
    
    # Run tests
    results.append(("PostgreSQL Connection", test_postgres_connection()))
    results.append(("Elasticsearch Connection", test_elasticsearch_connection()))
    results.append(("Apex Query Test", test_apex_query()))
    results.append(("Configuration Check", check_configuration()))
    
    # Summary
    print_header("PRE-FLIGHT CHECK SUMMARY")
    
    all_passed = True
    for test_name, passed in results:
        status = "✓ PASS" if passed else "✗ FAIL"
        print(f"{status} - {test_name}")
        if not passed:
            all_passed = False
    
    print("\n" + "=" * 80)
    
    if all_passed:
        print("✓ ALL CHECKS PASSED - Ready to run ingestion!")
        print("\nRun the ingestion with:")
        print("  python ingest_apex_lab_monthly.py")
    else:
        print("✗ SOME CHECKS FAILED - Please fix errors before running ingestion")
        print("\nReview the errors above and:")
        print("  1. Check .env file credentials")
        print("  2. Verify network connectivity")
        print("  3. Ensure PostgreSQL tables exist")
        print("  4. Verify Elasticsearch is running")
    
    print("=" * 80)


if __name__ == "__main__":
    main()
