# Apex Lab Data Ingestion System

**Version:** 1.0  
**Date:** December 19, 2025  
**Status:** Ready for Production

---

## 📖 Overview

This system ingests Apex lab results from PostgreSQL into Elasticsearch using a month-by-month approach for safe, efficient, and re-runnable data processing.

**Key Principle:** Complete separation from HIS system - uses dedicated index and does not modify any HIS data or processes.

---

## 🎯 Features

- ✅ **Month-by-Month Processing** - Sequential ingestion (Dec 2019 - Dec 2025)
- ✅ **Deterministic Document IDs** - No duplicates, safe to re-run
- ✅ **Database-Level Deduplication** - SQL DISTINCT ON
- ✅ **Separate Elasticsearch Index** - `apex_lab_results_v1`
- ✅ **HIS System Protection** - Zero impact on existing HIS operations
- ✅ **Comprehensive Logging** - Per-month tracking and statistics
- ✅ **Pre-flight Checks** - Verify connections before ingestion

---

## 📁 Files Overview

| File | Purpose | Use When |
|------|---------|----------|
| **`ingest_apex_lab_monthly.py`** | Main ingestion script | Running full or partial ingestion |
| **`apex_preflight_check.py`** | Pre-flight verification | Before first run or troubleshooting |
| **`apex_utils.py`** | Utility commands | Managing index, checking status |
| **`apex_lab.sql`** | Reference query | Understanding source data |
| **`APEX_INGESTION_GUIDE.md`** | Full documentation | Detailed reference |
| **`APEX_QUICKREF.md`** | Quick reference | Daily operations |
| **`APEX_IMPLEMENTATION_SUMMARY.md`** | Technical details | Understanding implementation |
| **`APEX_README.md`** | This file | Getting started |

---

## 🚀 Quick Start Guide

### 1. Pre-Flight Check (First Time)

```powershell
# Navigate to project
cd "c:\Users\10015706\Desktop\Nandhini\Data Lake\DataLake_ElasticSearch"

# Activate environment
& .venv\Scripts\Activate.ps1

# Run pre-flight check
python apex_preflight_check.py
```

**Expected Output:**
```
✓ PASS - PostgreSQL Connection
✓ PASS - Elasticsearch Connection
✓ PASS - Apex Query Test
✓ PASS - Configuration Check

✓ ALL CHECKS PASSED - Ready to run ingestion!
```

### 2. Run Ingestion

```powershell
python ingest_apex_lab_monthly.py
```

### 3. Monitor Progress

Watch console output for each month:
```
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
```

### 4. Verify Results

```powershell
# Check status
python apex_utils.py status

# View by month
python apex_utils.py by-month
```

---

## ⚙️ Configuration

### Date Range

Default: Dec 2019 - Dec 2025 (73 months)

To change, edit `ingest_apex_lab_monthly.py` lines 47-50:

```python
START_YEAR = 2019   # Start year
START_MONTH = 12    # Start month (1-12)
END_YEAR = 2025     # End year
END_MONTH = 12      # End month (1-12)
```

### Batch Size

Default: 500 documents per batch

To change, edit line 46:

```python
BATCH_SIZE = 500  # Range: 300-1000
```

---

## 📊 Time Estimates

| Records/Month | Processing Time | 73 Months Total |
|--------------|-----------------|-----------------|
| 500          | 5-10 seconds    | 10-15 minutes   |
| 1,000        | 10-15 seconds   | 15-20 minutes   |
| 5,000        | 30-60 seconds   | 40-75 minutes   |
| 10,000       | 1-2 minutes     | 1.5-2.5 hours   |

---

## 🔧 Common Operations

### Check Index Status
```powershell
python apex_utils.py status
```

### View Documents by Month
```powershell
python apex_utils.py by-month
```

### Re-run Specific Month

**Option 1:** Edit configuration and re-run
```python
# In ingest_apex_lab_monthly.py
START_YEAR = 2024
START_MONTH = 1
END_YEAR = 2024
END_MONTH = 1
```
```powershell
python ingest_apex_lab_monthly.py
```

**Option 2:** Delete month first
```powershell
python apex_utils.py delete-month 2024 1
```
Then update configuration and re-run.

### Delete Entire Index (⚠️ DESTRUCTIVE)
```powershell
python apex_utils.py delete
```

---

## 🛡️ Safety & Protection

### HIS System
- ✅ Separate Elasticsearch index (`apex_lab_results_v1`)
- ✅ No modification to HIS files or processes
- ✅ Can run while HIS is operational

### Database
- ✅ Sequential processing (one month at a time)
- ✅ No parallel queries
- ✅ Conservative batch size (500)

### Data Integrity
- ✅ Deterministic document IDs (MD5 hash)
- ✅ Same data → Same ID → Auto-update
- ✅ Re-runnable without duplicates

---

## 🔍 Verification

### Elasticsearch Queries

**Document Count:**
```powershell
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/apex_lab_results_v1/_count
```

**Sample Documents:**
```powershell
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/apex_lab_results_v1/_search?size=3
```

**Specific Month:**
```json
POST /apex_lab_results_v1/_search
{
  "query": {
    "term": {
      "ingestion_month": "2024-01"
    }
  },
  "size": 100
}
```

---

## 🐛 Troubleshooting

### Connection Issues

**Test PostgreSQL:**
```powershell
python -c "import psycopg2; conn=psycopg2.connect(host='10.10.100.41', port=5432, database='postgres', user='postgres', password='Aigh@123'); print('✓ OK'); conn.close()"
```

**Test Elasticsearch:**
```powershell
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/_cluster/health
```

### Slow Ingestion
1. Reduce `BATCH_SIZE` to 300-500
2. Check database server load
3. Check network latency

### Failed Month
1. Check console logs for error details
2. Re-run the script (safe with deterministic IDs)
3. Verify source data in PostgreSQL

### Pre-flight Check Fails
1. Verify credentials in `.env` file
2. Check network connectivity
3. Ensure Apex tables exist in PostgreSQL
4. Verify Elasticsearch is running

---

## 📚 Documentation

- **Getting Started:** This file (`APEX_README.md`)
- **Quick Reference:** `APEX_QUICKREF.md`
- **Full Guide:** `APEX_INGESTION_GUIDE.md`
- **Implementation:** `APEX_IMPLEMENTATION_SUMMARY.md`

---

## 💡 Key Concepts

### Deterministic Document IDs

Each document gets a unique ID based on:
```
UHID + Bill No + Service ID + Parameter ID + Normalized Result
```

**Example:**
```python
uhid = "P123456"
bill_no = "SRN789"
service_id = "LAB001"
parameter_id = "PARAM01"
result = "Normal"

# Generates: a1b2c3d4e5f6... (MD5 hash)
```

**Benefits:**
- Same record → Same ID → Update (not duplicate)
- Re-running is safe
- Idempotent ingestion

### Month-by-Month Processing

```
2019-12 → 2020-01 → 2020-02 → ... → 2025-12
```

Each month:
1. Fetches data for month from PostgreSQL
2. Generates deterministic document IDs
3. Bulk indexes to Elasticsearch
4. Logs success/failure statistics

**SQL Filter:**
```sql
WHERE ServiceRqstDate >= '2019-12-01 00:00:00'
  AND ServiceRqstDate < '2020-01-01 00:00:00'
```

---

## ⚠️ Important Reminders

### DO NOT:
- ❌ Run multiple ingestion processes in parallel
- ❌ Modify SQL deduplication logic (DISTINCT ON)
- ❌ Change document ID generation
- ❌ Touch HIS files or indexes

### SAFE TO:
- ✅ Re-run any month anytime
- ✅ Stop and resume ingestion
- ✅ Run while HIS is operational
- ✅ Adjust date ranges and batch size

---

## 🎯 Next Steps After Ingestion

### 1. Verify Data Quality
```powershell
python apex_utils.py status
python apex_utils.py by-month
```

### 2. Compare with Source
Check document counts match expected values from PostgreSQL.

### 3. Update Backend API (Optional)
Add endpoints to query `apex_lab_results_v1` if needed.

### 4. Update Frontend UI (Optional)
Add data source selector (HIS/Apex/Both).

### 5. Schedule Incremental Updates
Create scheduled task for monthly updates:
- Run for current month weekly/daily
- Add new data as it arrives

---

## 📞 Support

**Run into issues?**

1. Check [APEX_INGESTION_GUIDE.md](APEX_INGESTION_GUIDE.md)
2. Run `python apex_preflight_check.py`
3. Review console error logs
4. Verify `.env` configuration

**Quick Commands:**
```powershell
# Status check
python apex_utils.py status

# By month breakdown
python apex_utils.py by-month

# Pre-flight check
python apex_preflight_check.py
```

---

## ✅ Pre-Ingestion Checklist

Before running the full ingestion:

- [ ] Run pre-flight check (`python apex_preflight_check.py`)
- [ ] All checks passed
- [ ] Date range configured correctly
- [ ] Batch size appropriate (500 recommended)
- [ ] PostgreSQL connection verified
- [ ] Elasticsearch connection verified
- [ ] HIS system operational (won't be affected)
- [ ] Sufficient time allocated (see time estimates)

**All set?** Run: `python ingest_apex_lab_monthly.py`

---

**Created:** December 19, 2025  
**Version:** 1.0  
**Target Index:** `apex_lab_results_v1`  
**Date Range:** Dec 2019 - Dec 2025 (73 months)
