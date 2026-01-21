# Apex Lab Data Ingestion - Quick Start Guide

## Overview
This script ingests Apex lab data into a NEW isolated Elasticsearch index for testing and performance validation.

**IMPORTANT**: 
- ✅ Creates NEW index: `apex_lab_results_v1`
- ✅ Does NOT touch existing `lab-results` index
- ✅ Does NOT affect Flask backend
- ✅ Completely isolated testing environment

## Prerequisites

1. **Python packages** (install if needed):
   ```bash
   pip install psycopg2-binary
   ```

2. **Update credentials** in `ingest_apex_lab_monthly.py`:
   - Line 45: PostgreSQL password
   - Line 53: Elasticsearch password

## Usage

### Basic Usage (December 2019 - from apex_lab.sql)
```bash
python ingest_apex_lab_monthly.py --year 2019 --month 12
```

### Other months
```bash
# January 2020
python ingest_apex_lab_monthly.py --year 2020 --month 1

# February 2020
python ingest_apex_lab_monthly.py --year 2020 --month 2
```

## What the Script Does

1. **Connects to PostgreSQL** - Fetches Apex lab data for specified month
2. **Creates new index** - `apex_lab_results_v1` with proper mapping
3. **Bulk indexes data** - 500 records per batch with retry logic
4. **Logs everything** - Creates log file with timestamp
5. **Reports metrics**:
   - Records fetched
   - Records indexed successfully
   - Errors encountered
   - Time taken (fetch, index, total)

## Output

### Console Output
You'll see real-time progress:
```
🚀 APEX LAB DATA INGESTION - 2019-12
Target Index: apex_lab_results_v1 (ISOLATED)

🔌 Connecting to Elasticsearch...
✅ Connected to Elasticsearch

📝 Creating new index: apex_lab_results_v1
✅ Index created successfully

📊 Fetching Apex data for 2019-12
✅ Fetched 15,234 records in 12.45 seconds

📤 Starting bulk indexing (batch size: 500)...
   Processing batch 1/31 (500 records)...
   ✅ Batch 1: 500 indexed, 0 errors
   ...
```

### Log File
Created automatically: `apex_ingestion_YYYYMMDD_HHMMSS.log`

### Final Summary
```
📊 INGESTION SUMMARY
================================================================================
Index Name:           apex_lab_results_v1
Month:                2019-12
Records Fetched:      15,234
Successfully Indexed: 15,234
Errors:               0
Success Rate:         100.00%

⏱️  Database Fetch Time:   12.45 seconds
⏱️  Indexing Time:         8.23 seconds
⏱️  Total Duration:        20.68 seconds
```

## Verification

### Check record count
```bash
curl -u elastic:password https://172.17.88.216:9200/apex_lab_results_v1/_count -k
```

### Sample query
```bash
curl -u elastic:password https://172.17.88.216:9200/apex_lab_results_v1/_search?size=1 -k
```

### Using Python
```python
from backend.es_client import ElasticsearchClient

client = ElasticsearchClient("https://172.17.88.216:9200", "elastic", "password")
result = client.count(index='apex_lab_results_v1')
print(f"Total documents: {result['count']}")
```

## Important Notes

### ✅ What This Script DOES
- Creates isolated test index `apex_lab_results_v1`
- Ingests one month of Apex data
- Measures performance metrics
- Logs everything for review

### ❌ What This Script DOES NOT DO
- Does NOT modify `lab-results` index
- Does NOT change any aliases
- Does NOT connect to Flask backend
- Does NOT affect existing searches

## Next Steps (Future - Not Implemented Yet)

1. **Performance Validation**
   - Review ingestion times
   - Check data quality
   - Verify record counts

2. **Incremental Ingestion**
   - Implement continuous/scheduled ingestion
   - Add duplicate detection
   - Handle updates

3. **Backend Integration** (Separate step)
   - Create alias strategy
   - Update Flask to support both indices
   - Implement search across both sources

## Troubleshooting

### Connection Issues
- Check PostgreSQL connection: `10.10.100.41:5432`
- Check Elasticsearch connection: `https://172.17.88.216:9200`
- Verify credentials are correct

### Slow Performance
- Adjust `BULK_SIZE` (currently 500)
- Check database query performance
- Review network latency

### Errors During Indexing
- Check log file for details
- Script has 3 retry attempts with exponential backoff
- Failed batches are logged with error details

## Configuration Options

Edit `ingest_apex_lab_monthly.py` to customize:

```python
BULK_SIZE = 500        # Records per batch (increase for faster ingestion)
MAX_RETRIES = 3        # Retry attempts for failed batches
NEW_INDEX_NAME = ...   # Change index name if needed
```
