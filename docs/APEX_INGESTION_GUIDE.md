# Apex Lab Data Monthly Ingestion Guide

## Overview

This guide covers the month-by-month ingestion of Apex lab data into Elasticsearch.

**Target Index:** `apex_lab_results_v1`  
**Source Database:** PostgreSQL DataLake_Postgres (10.10.100.41)  
**Ingestion Strategy:** Sequential month-by-month processing

---

## Key Features

✅ **Deterministic Document IDs** - Prevents duplicates using hash of:
- UHID + Bill No + Service ID + Parameter ID + Normalized Result

✅ **Month-by-Month Processing** - Safe sequential ingestion (no parallel processing)

✅ **Re-runnable** - Can re-run specific months without duplication

✅ **Separate from HIS** - Uses dedicated index `apex_lab_results_v1`

✅ **Deduplication** - SQL query uses `DISTINCT ON` at database level

---

## Files

| File | Purpose |
|------|---------|
| `ingest_apex_lab_monthly.py` | Main ingestion script |
| `apex_lab.sql` | Original Apex query (reference only) |
| `APEX_INGESTION_GUIDE.md` | This documentation |

---

## Configuration

### Date Range

Edit `ingest_apex_lab_monthly.py` lines 47-50:

```python
# Date range for ingestion
START_YEAR = 2019
START_MONTH = 12
END_YEAR = 2025  # Current year
END_MONTH = 12   # Current month
```

### Batch Size

Default: 500 documents per batch

```python
BATCH_SIZE = 500
```

Adjust if needed (recommended range: 500-1000)

---

## Usage

### Full Ingestion (All Months)

```powershell
# Activate virtual environment
& .venv\Scripts\Activate.ps1

# Run ingestion
python ingest_apex_lab_monthly.py
```

### Custom Date Range

Edit the script to change START_YEAR/MONTH and END_YEAR/MONTH, then run:

```powershell
python ingest_apex_lab_monthly.py
```

### Re-run Specific Month

To re-ingest only January 2024:

```python
# Edit in script
START_YEAR = 2024
START_MONTH = 1
END_YEAR = 2024
END_MONTH = 1
```

Then run the script. Since document IDs are deterministic, duplicates will be automatically overwritten (updated).

---

## Expected Output

```
================================================================================
Apex Lab Results Monthly Ingestion - PostgreSQL to Elasticsearch
================================================================================
Source: PostgreSQL (10.10.100.41/postgres)
Target: Elasticsearch (https://172.17.88.216:9200/apex_lab_results_v1)
Date Range: 2019-12 to 2025-12
Batch Size: 500
================================================================================

Connected to PostgreSQL: 10.10.100.41/postgres
Connected to Elasticsearch: https://172.17.88.216:9200
Index 'apex_lab_results_v1' already exists

Total months to process: 73

================================================================================
Processing Month: 2019-12
Date Range: 2019-12-01 to 2020-01-01 (exclusive)
================================================================================
Executing query for 2019-12...
Fetching data in batches...
  [2019-12] Indexed 500 documents...
  [2019-12] Indexed 1000 documents...
✓ Month 2019-12 Complete:
  - Successfully indexed: 1234 documents
  - Failed: 0 documents

================================================================================
Processing Month: 2020-01
Date Range: 2020-01-01 to 2020-02-01 (exclusive)
================================================================================
...
```

---

## Time Estimates

Based on 500-1000 records per month:

| Records/Month | Time per Month | 73 Months Total |
|---------------|----------------|-----------------|
| 500           | ~5-10 seconds  | ~10-15 minutes  |
| 1,000         | ~10-15 seconds | ~15-20 minutes  |
| 5,000         | ~30-60 seconds | ~40-75 minutes  |
| 10,000        | ~1-2 minutes   | ~1.5-2.5 hours  |

---

## Document ID Strategy

Each document gets a unique MD5 hash ID:

```python
# Components
uhid = "P123456"
bill_no = "SRN789"
service_id = "LAB001"
parameter_id = "PARAM01"
result = "Normal"

# Generate ID
unique_string = "P123456|SRN789|LAB001|PARAM01|normal"
document_id = md5(unique_string) = "a1b2c3d4e5f6..."
```

**Benefits:**
- Same data → Same ID → Automatic update (no duplicate)
- Re-running a month overwrites existing documents
- Idempotent ingestion

---

## Elasticsearch Index Schema

```json
{
  "mappings": {
    "properties": {
      "uhid": { "type": "keyword" },
      "patient_name": { "type": "text" },
      "episode_type": { "type": "keyword" },
      "age": { "type": "integer" },
      "sex": { "type": "keyword" },
      "p_city": { "type": "keyword" },
      "p_state": { "type": "keyword" },
      "mobileno": { "type": "keyword" },
      "bill_no": { "type": "keyword" },
      "billed_datetime": { "type": "date" },
      "service_id": { "type": "keyword" },
      "service_name": { "type": "keyword" },
      "department_id": { "type": "keyword" },
      "department_name": { "type": "keyword" },
      "item_id": { "type": "keyword" },
      "item_name": { "type": "keyword" },
      "parameter_id": { "type": "keyword" },
      "parameter_name": { "type": "text" },
      "doctor_name": { "type": "keyword" },
      "result": { "type": "text" },
      "unit_name": { "type": "keyword" },
      "resultdatetime": { "type": "date" },
      "referencerange": { "type": "text" },
      "normal": { "type": "keyword" },
      "bill_amount": { "type": "float" },
      "cancelled": { "type": "boolean" },
      "indexed_at": { "type": "date" },
      "ingestion_month": { "type": "keyword" }
    }
  }
}
```

---

## Verification

### Check Document Count

```powershell
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/apex_lab_results_v1/_count
```

### Check Sample Documents

```powershell
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/apex_lab_results_v1/_search?size=5
```

### Check Specific Month

```json
POST /apex_lab_results_v1/_search
{
  "query": {
    "term": {
      "ingestion_month": "2024-01"
    }
  }
}
```

---

## Troubleshooting

### Issue: "Connection refused" or timeout

**Solution:** Check network connectivity and credentials in `.env`

```powershell
# Test PostgreSQL
python -c "import psycopg2; conn=psycopg2.connect(host='10.10.100.41', port=5432, database='postgres', user='postgres', password='Aigh@123'); print('Connected'); conn.close()"

# Test Elasticsearch
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/_cluster/health
```

### Issue: "Index already exists"

This is normal. The script will use the existing index.

### Issue: Month ingestion failed

Re-run the script with the same date range. Deterministic IDs ensure no duplicates.

### Issue: Slow ingestion

- Reduce `BATCH_SIZE` to 500 or lower
- Check database server load
- Check network latency

---

## Safety Features

1. **Sequential Processing** - One month at a time (no parallel)
2. **Shared Database Safety** - Won't overload source DB
3. **Deterministic IDs** - Prevents duplicates
4. **Month Tracking** - `ingestion_month` field for debugging
5. **Error Logging** - Detailed logs for troubleshooting
6. **Separate Index** - Won't affect HIS data

---

## Important Notes

⚠️ **DO NOT** modify the Apex SQL query logic (deduplication is critical)  
⚠️ **DO NOT** run parallel ingestion processes  
⚠️ **DO NOT** delete the index while ingestion is running  
⚠️ **DO NOT** change the document ID generation logic  

✅ Safe to re-run any month  
✅ Safe to stop and resume  
✅ Safe to run while HIS system is operational  

---

## Next Steps

After successful ingestion:

1. **Verify Data Quality**
   - Check document counts per month
   - Verify sample records
   - Compare with source database counts

2. **Update API (if needed)**
   - Modify backend to query `apex_lab_results_v1`
   - Add Apex-specific search endpoints

3. **Update Frontend (if needed)**
   - Add Apex data source selector
   - Update UI to handle Apex-specific fields

4. **Schedule Incremental Updates**
   - Create cron job for monthly updates
   - Run for current month daily/weekly

---

**Created:** December 19, 2025  
**Version:** 1.0  
**Script:** `ingest_apex_lab_monthly.py`  
**Index:** `apex_lab_results_v1`
