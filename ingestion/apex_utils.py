"""
Apex Lab Ingestion Utilities
Helper script for managing the Apex lab results Elasticsearch index
"""

import os
import sys
from elasticsearch import Elasticsearch
from dotenv import load_dotenv
import json

# Load environment variables
load_dotenv()

# Elasticsearch Configuration
ES_HOST = os.getenv('ELASTIC_HOST', 'https://172.17.88.216:9200')
ES_USERNAME = os.getenv('ELASTIC_USERNAME', 'elastic')
ES_PASSWORD = os.getenv('ELASTIC_PASSWORD', 'UCEpPvPbuUrm*SjP2+4U')
ES_INDEX = 'apex_lab_results_v1'


def get_es_client():
    """Get Elasticsearch client"""
    return Elasticsearch(
        [ES_HOST],
        basic_auth=(ES_USERNAME, ES_PASSWORD),
        verify_certs=False,
        ssl_show_warn=False
    )


def check_index_status():
    """Check if index exists and show document count"""
    es = get_es_client()
    
    print("=" * 80)
    print("Apex Lab Results Index Status")
    print("=" * 80)
    print(f"Index: {ES_INDEX}")
    print(f"Elasticsearch: {ES_HOST}")
    print("=" * 80)
    
    try:
        if es.indices.exists(index=ES_INDEX):
            print(f"✓ Index '{ES_INDEX}' exists")
            
            # Get document count
            count = es.count(index=ES_INDEX)
            print(f"✓ Total documents: {count['count']:,}")
            
            # Get index stats
            stats = es.indices.stats(index=ES_INDEX)
            size_bytes = stats['indices'][ES_INDEX]['total']['store']['size_in_bytes']
            size_mb = size_bytes / (1024 * 1024)
            print(f"✓ Index size: {size_mb:.2f} MB")
            
            # Check sample document
            sample = es.search(index=ES_INDEX, size=1)
            if sample['hits']['hits']:
                print("\n✓ Sample document found:")
                doc = sample['hits']['hits'][0]['_source']
                print(f"  - UHID: {doc.get('uhid')}")
                print(f"  - Patient: {doc.get('patient_name')}")
                print(f"  - Bill No: {doc.get('bill_no')}")
                print(f"  - Month: {doc.get('ingestion_month')}")
                print(f"  - Indexed At: {doc.get('indexed_at')}")
        else:
            print(f"✗ Index '{ES_INDEX}' does not exist")
            print("  Run ingest_apex_lab_monthly.py to create it")
    except Exception as e:
        print(f"✗ Error: {e}")
    
    print("=" * 80)


def count_by_month():
    """Show document count by ingestion month"""
    es = get_es_client()
    
    print("=" * 80)
    print("Documents by Month")
    print("=" * 80)
    
    try:
        # Aggregation by month
        agg_query = {
            "size": 0,
            "aggs": {
                "by_month": {
                    "terms": {
                        "field": "ingestion_month",
                        "size": 100,
                        "order": {"_key": "asc"}
                    }
                }
            }
        }
        
        result = es.search(index=ES_INDEX, body=agg_query)
        buckets = result['aggregations']['by_month']['buckets']
        
        if buckets:
            total = 0
            for bucket in buckets:
                month = bucket['key']
                count = bucket['doc_count']
                total += count
                print(f"{month}: {count:,} documents")
            print("-" * 80)
            print(f"Total: {total:,} documents")
        else:
            print("No documents found")
    except Exception as e:
        print(f"✗ Error: {e}")
    
    print("=" * 80)


def delete_index():
    """Delete the Apex lab results index (DESTRUCTIVE!)"""
    es = get_es_client()
    
    print("=" * 80)
    print("⚠️  DELETE INDEX WARNING")
    print("=" * 80)
    print(f"This will DELETE index: {ES_INDEX}")
    print("ALL DATA WILL BE LOST!")
    print("=" * 80)
    
    confirm = input("Type 'DELETE' to confirm: ")
    
    if confirm == "DELETE":
        try:
            if es.indices.exists(index=ES_INDEX):
                es.indices.delete(index=ES_INDEX)
                print(f"✓ Index '{ES_INDEX}' deleted successfully")
            else:
                print(f"✗ Index '{ES_INDEX}' does not exist")
        except Exception as e:
            print(f"✗ Error deleting index: {e}")
    else:
        print("✗ Deletion cancelled")
    
    print("=" * 80)


def delete_month(year, month):
    """Delete all documents for a specific month"""
    es = get_es_client()
    
    month_str = f"{year}-{month:02d}"
    
    print("=" * 80)
    print(f"Delete Month: {month_str}")
    print("=" * 80)
    
    try:
        # Count documents first
        count_query = {
            "query": {
                "term": {
                    "ingestion_month": month_str
                }
            }
        }
        
        count = es.count(index=ES_INDEX, body=count_query)
        doc_count = count['count']
        
        print(f"Found {doc_count:,} documents for {month_str}")
        
        if doc_count > 0:
            confirm = input(f"Delete {doc_count:,} documents? (yes/no): ")
            
            if confirm.lower() == 'yes':
                # Delete by query
                delete_query = {
                    "query": {
                        "term": {
                            "ingestion_month": month_str
                        }
                    }
                }
                
                result = es.delete_by_query(index=ES_INDEX, body=delete_query)
                print(f"✓ Deleted {result['deleted']:,} documents")
            else:
                print("✗ Deletion cancelled")
        else:
            print(f"No documents found for {month_str}")
    except Exception as e:
        print(f"✗ Error: {e}")
    
    print("=" * 80)


def show_help():
    """Show help menu"""
    print("=" * 80)
    print("Apex Lab Ingestion Utilities")
    print("=" * 80)
    print("Usage: python apex_utils.py <command>")
    print()
    print("Commands:")
    print("  status       - Check index status and document count")
    print("  by-month     - Show document count by ingestion month")
    print("  delete       - Delete entire index (DESTRUCTIVE!)")
    print("  delete-month - Delete specific month's data")
    print("  help         - Show this help message")
    print()
    print("Examples:")
    print("  python apex_utils.py status")
    print("  python apex_utils.py by-month")
    print("  python apex_utils.py delete")
    print("  python apex_utils.py delete-month 2024 1")
    print("=" * 80)


def main():
    """Main entry point"""
    if len(sys.argv) < 2:
        show_help()
        return
    
    command = sys.argv[1].lower()
    
    if command == "status":
        check_index_status()
    elif command == "by-month":
        count_by_month()
    elif command == "delete":
        delete_index()
    elif command == "delete-month":
        if len(sys.argv) < 4:
            print("Usage: python apex_utils.py delete-month <year> <month>")
            print("Example: python apex_utils.py delete-month 2024 1")
        else:
            year = int(sys.argv[2])
            month = int(sys.argv[3])
            delete_month(year, month)
    elif command == "help":
        show_help()
    else:
        print(f"Unknown command: {command}")
        show_help()


if __name__ == "__main__":
    main()
