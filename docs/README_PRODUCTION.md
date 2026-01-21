# Lab Reports Search - Production Setup

## Overview
This is the production-ready lab reports search system with web UI.

---

## Files Structure

```
DataLake_ElasticSearch/
├── .env                                    # Configuration (DB & ElasticSearch credentials)
├── search_ui_flask.py                      # Flask Web UI (Production)
├── templates/                              # Web UI templates
│   └── search_interface.html              # Search interface
├── HIS_Lab.sql                             # Production SQL query (28 tables)
├── OPDIPER_query.txt                       # Additional query reference
├── MSSQL_PostgreSQL_Table_Mapping.md      # Table mapping document
├── cleanup_poc.py                          # Cleanup script (already executed)
└── .venv/                                  # Python virtual environment
```

---

## Quick Start

### 1. Update Configuration (.env)
```bash
# Update with production PostgreSQL credentials
POSTGRES_HOST=10.10.102.141
POSTGRES_PORT=5432
POSTGRES_DATABASE=Data_Lake
POSTGRES_USER=postgres
POSTGRES_PASSWORD=<production_password>

# Update with production Elasticsearch credentials
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=<production_password>
```

### 2. Start Web UI
```bash
cd "C:\Users\10015706\Desktop\Nandhini\Data Lake\DataLake_ElasticSearch"
.venv\Scripts\activate
python search_ui_flask.py
```

### 3. Access Web Interface
Open browser: **http://localhost:5000**

---

## Production ETL Pipeline (To Be Created)

### Source: PostgreSQL Tables (HIS_ prefixed)
All MSSQL tables are loaded into PostgreSQL with `HIS_` prefix:
- HIS_O_OPBill, HIS_O_IPBill, HIS_O_EmergencyBill
- HIS_M_Patient, HIS_M_Inpatient
- HIS_d_opbill, HIS_D_IPBill, HIS_D_Emergencybill
- And 20 more tables (see MSSQL_PostgreSQL_Table_Mapping.md)

### Target: Elasticsearch Index
- Index Name: `lab-reports-production` (or as configured)
- Document Structure: Lab test results with patient demographics

### ETL Script Requirements
1. Read from PostgreSQL (HIS_ tables)
2. Use HIS_Lab.sql as query reference
3. Transform and load to Elasticsearch
4. Schedule for incremental updates

---

## Table Mapping Reference

See **MSSQL_PostgreSQL_Table_Mapping.md** for complete table mapping:
- 28 tables mapped from MSSQL to PostgreSQL
- All PostgreSQL tables have `HIS_` prefix
- Master, Operational, Detail, and Link tables categorized
- Relationship diagrams included

---

## Web UI Features

### Search Interface
- Search by UHID (Patient ID)
- Real-time results display
- Status indicator (Connected/Disconnected)

### Results Table
- Patient Name, Age, Sex
- Test Details (Service, Item, Parameter)
- Results with Units and Reference Range
- Result DateTime

### API Endpoints
- `GET /` - Web interface
- `GET /api/status` - Connection status
- `POST /api/search` - Search by UHID

---

## System Architecture

```
┌─────────────┐      ┌──────────────┐      ┌────────────────┐
│  PostgreSQL │ ───> │  ETL Script  │ ───> │ Elasticsearch  │
│  (HIS_*)    │      │  (To Create) │      │ (Ubuntu 8.19.8)│
└─────────────┘      └──────────────┘      └────────────────┘
                                                     │
                                                     │
                                            ┌────────▼────────┐
                                            │  Flask Web UI   │
                                            │  (localhost:5000)│
                                            └─────────────────┘
                                                     │
                                            ┌────────▼────────┐
                                            │   Web Browser   │
                                            └─────────────────┘
```

---

## Dependencies

### Python Packages (in .venv)
```
flask
elasticsearch==8.19.0
requests
python-dotenv
pyodbc (for future MSSQL direct access if needed)
```

### External Services
- PostgreSQL (10.10.102.141:5432) - Data_Lake database
- Elasticsearch (172.17.88.216:9200) - Ubuntu 8.19.8

---

## Production Checklist

- [x] POC files cleaned up
- [x] Table mapping documented
- [x] Web UI ready
- [ ] Update .env with production credentials
- [ ] Create production ETL script
- [ ] Test ETL with HIS_ tables
- [ ] Load data to Elasticsearch
- [ ] Test search functionality
- [ ] Schedule ETL for incremental updates
- [ ] Deploy to production server (if needed)

---

## Next Steps

1. **Update Credentials**
   - Get production PostgreSQL password
   - Get production Elasticsearch password
   - Update .env file

2. **Create ETL Script**
   - Use HIS_Lab.sql as reference
   - Connect to PostgreSQL Data_Lake database
   - Query HIS_ prefixed tables
   - Load to Elasticsearch

3. **Test & Deploy**
   - Verify data accuracy
   - Test search functionality
   - Schedule automated runs

---

## Support

For table mapping questions, refer to:
- **MSSQL_PostgreSQL_Table_Mapping.md** - Complete table mapping
- **HIS_Lab.sql** - Production query with all 28 tables
- **OPDIPER_query.txt** - Additional query reference

---

## Notes

- **POC Cleanup:** Executed on December 15, 2025
  - Deleted 43 test/demo files
  - Kept 6 production files + templates + .venv
  
- **Elasticsearch:** Version 8.19.8 on Ubuntu
  - Using `requests` library for compatibility
  - SSL verification disabled (development)

- **Web UI:** Flask development server
  - For production: Consider using Gunicorn/uWSGI
  - Currently runs on port 5000

---

## Version
- **Created:** December 15, 2025
- **Status:** Production Ready (awaiting ETL implementation)
- **Last Updated:** December 15, 2025
