# Apex Lab Ingestion - Quick Reference

## 🚀 Quick Start

```powershell
# 1. Activate environment
& .venv\Scripts\Activate.ps1

# 2. Run pre-flight check (RECOMMENDED)
python apex_preflight_check.py

# 3. Run ingestion
python ingest_apex_lab_monthly.py
```

---

## 📋 Common Commands

### Check Status
```powershell
python apex_utils.py status
```

### View Documents by Month
```powershell
python apex_utils.py by-month
```

### Delete Entire Index (⚠️ DESTRUCTIVE)
```powershell
python apex_utils.py delete
```

### Delete Specific Month
```powershell
python apex_utils.py delete-month 2024 1  # Deletes Jan 2024
```

---

## 🔧 Configuration

Edit `ingest_apex_lab_monthly.py`:

```python
# Date range for ingestion
START_YEAR = 2019
START_MONTH = 12
END_YEAR = 2025
END_MONTH = 12

# Batch size
BATCH_SIZE = 500
```

---

## 🎯 Key Features

✅ **Deterministic IDs** - No duplicates (same data = same ID)  
✅ **Month-by-Month** - Sequential processing  
✅ **Re-runnable** - Safe to re-run any month  
✅ **Separate Index** - `apex_lab_results_v1` (HIS untouched)  

---

## 📊 Verification

### Count Documents
```powershell
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/apex_lab_results_v1/_count
```

### View Sample
```powershell
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/apex_lab_results_v1/_search?size=3
```

---

## ⏱️ Time Estimates

| Records/Month | Processing Time | 73 Months Total |
|--------------|-----------------|-----------------|
| 500          | ~5-10 sec       | ~10-15 min      |
| 1,000        | ~10-15 sec      | ~15-20 min      |
| 5,000        | ~30-60 sec      | ~40-75 min      |

---

## 🔑 Index Details

**Name:** `apex_lab_results_v1`  
**Type:** Lab results from Apex system  
**Source:** PostgreSQL (10.10.100.41)  
**Fields:** 27 (same as HIS + `ingestion_month`)  

---

## 🛡️ Safety

- ✅ Sequential processing (no parallel)
- ✅ Shared DB safe (won't overload)
- ✅ HIS system untouched
- ✅ Re-run safe (deterministic IDs)

---

## 📁 Files

| File | Purpose |
|------|---------|
| `ingest_apex_lab_monthly.py` | Main ingestion script |
| `apex_utils.py` | Utility commands |
| `APEX_INGESTION_GUIDE.md` | Full documentation |
| `APEX_QUICKREF.md` | This quick reference |
| `apex_lab.sql` | Original query (reference) |

---

## 🐛 Troubleshooting

### Connection Issues
```powershell
# Test PostgreSQL
python -c "import psycopg2; conn=psycopg2.connect(host='10.10.100.41', port=5432, database='postgres', user='postgres', password='Aigh@123'); print('OK'); conn.close()"

# Test Elasticsearch
curl -k -u elastic:UCEpPvPbuUrm*SjP2+4U https://172.17.88.216:9200/_cluster/health
```

### Slow Ingestion
- Reduce `BATCH_SIZE` to 500 or 300
- Check DB server load

### Failed Month
- Re-run the script (safe, uses deterministic IDs)
- Check logs for specific error

---

**Need Help?** See [APEX_INGESTION_GUIDE.md](APEX_INGESTION_GUIDE.md) for full documentation.
