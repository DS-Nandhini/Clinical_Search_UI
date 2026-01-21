# Lab Search Application - Data Lake ElasticSearch

## Overview

A comprehensive lab data search and analysis platform with three integrated search interfaces:

1. **UHID Search** - Patient-centric lab results lookup by UHID
2. **Lab Cohort Search** ⭐ **NEW** - Test-driven cohort discovery with natural language queries and visualization
3. **Research Search** - Advanced analytics and multi-parameter search

## Project Structure

```
DataLake_ElasticSearch/
├── backend/                    # Backend API files
│   ├── uhid_search_api.py                 # UHID search API (Port 5001)
│   ├── research_search_api.py             # Research search API (Port 5002)
│   ├── lab_cohort_search_api.py           # Lab cohort search API (Port 5003) ⭐ NEW
│   ├── lab_search_app.py                  # Legacy lab search
│   └── es_client.py                       # Elasticsearch client
│
├── frontend/                   # React + TypeScript frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── UHIDSearch/                # UHID search UI
│   │   │   ├── ResearchSearch/            # Research search UI
│   │   │   └── LabCohortSearch/           # Lab cohort search UI ⭐ NEW
│   │   ├── api/                           # API client modules
│   │   └── routes/                        # Application routing
│   └── package.json                       # Frontend dependencies
│
├── ingestion/                  # Data ingestion scripts
│   ├── ingest_his_lab_v2.py               # HIS lab data ingestion
│   ├── ingest_apex_lab_monthly.py         # APEX monthly ingestion
│   └── ingest_patient_mapping.py          # Patient mapping ingestion
│
├── scripts/                    # Startup and utility scripts
├── sql/                        # SQL query files
├── docs/                       # Project documentation
├── Apex_HIS_PatientMapping/    # Patient mapping module
│
├── .env                        # Environment variables
├── requirements.txt            # Python dependencies
├── START_ALL_SERVICES_COMPLETE.bat        # Master startup script ⭐
├── start_uhid_api.bat                     # UHID API startup
├── start_research_api.bat                 # Research API startup
├── start_lab_cohort_api.bat               # Lab cohort API startup ⭐ NEW
└── start_frontend.bat                     # Frontend startup
```

## Quick Start

### Option 1: Start All Services (Recommended) ⭐
```cmd
START_ALL_SERVICES_COMPLETE.bat
```
This will start:
- UHID Search API (Port 5001)
- Research Search API (Port 5002)
- Lab Cohort Search API (Port 5003) ⭐ NEW
- Frontend UI (Port 5173)

### Option 2: Start Individual Services

**Lab Cohort Search API:** ⭐ NEW
```cmd
start_lab_cohort_api.bat
```

**UHID Search API:**
```cmd
start_uhid_api.bat
```

**Research Search API:**
```cmd
start_research_api.bat
```

**Frontend:**
```cmd
cd frontend
npm run dev
```

### Option 3: Manual Start

Activate virtual environment and start APIs:
```powershell
.\.venv\Scripts\Activate.ps1

# Start each API in separate terminals
python backend\uhid_search_api.py        # Port 5001
python backend\research_search_api.py    # Port 5002
python backend\lab_cohort_search_api.py  # Port 5003 ⭐ NEW
```

## Access Points

### Backend APIs
- **UHID Search API:** http://localhost:5001
- **Research Search API:** http://localhost:5002
- **Lab Cohort Search API:** http://localhost:5003 ⭐ NEW

### Frontend UI
- **Main Application:** http://localhost:5173
- **UHID Search:** http://localhost:5173/uhid-search
- **Lab Cohort Search:** http://localhost:5173/lab-cohort-search ⭐ NEW
- **Research Search:** http://localhost:5173/research-search

## Features

### 🔍 UHID Search
- Search lab results by patient UHID
- View test history timeline
- Filter by test type, date range
- Patient demographics integration
- Mapping between HIS and APEX UHIDs

### 🧪 Lab Cohort Search ⭐ NEW
- **Natural language queries**: `"creatinine < 1.5"`, `"hemoglobin < 10 and glucose > 140"`
- **Structured filter builder**: Add multiple test conditions with operators
- **Interactive visualizations**: Age distribution and value category donut charts
- **Flexible results view**: Group by UHID or show all test rows
- **Date filtering**: `"creatinine < 1.5 last 30 days"`
- **Multi-index search**: Searches both HIS and APEX simultaneously

### 📊 Research Search
- Multi-parameter lab test search
- Advanced filtering and analytics
- Date range filtering
- Test parameter selection

## Lab Cohort Search Examples ⭐

Find patients matching lab criteria:

```
"creatinine < 1.5"
"hemoglobin < 10 and creatinine > 2"
"glucose > 140"
"hba1c > 6.4"
"creatinine < 1.5 last 30 days"
```

See visualizations:
- **Age Distribution**: Patients by age groups (0-17, 18-30, 31-45, 46-60, 61-75, >75)
- **Value Categories**: Distribution by clinical ranges (Low/Normal/High)

View results:
- **Flat view**: All matching test results
- **Grouped view**: One row per patient with expandable test details

## Documentation

Comprehensive guides available in the root directory:

### Getting Started
- **[COMPLETE_SYSTEM_GUIDE.md](COMPLETE_SYSTEM_GUIDE.md)** - Complete system overview with all services
- **[GETTING_STARTED.md](GETTING_STARTED.md)** - Initial setup instructions

### Feature-Specific Guides
- **[LAB_COHORT_SEARCH_GUIDE.md](LAB_COHORT_SEARCH_GUIDE.md)** ⭐ NEW - Complete guide for Lab Cohort Search
- **[LAB_COHORT_QUICK_REF.md](LAB_COHORT_QUICK_REF.md)** ⭐ NEW - Quick reference for Lab Cohort Search
- **[UHID_SEARCH_GUIDE.md](UHID_SEARCH_GUIDE.md)** - UHID search functionality
- **[RESEARCH_SEARCH_README.md](RESEARCH_SEARCH_README.md)** - Research search documentation

### Technical Documentation
- **[SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md)** - System architecture overview
- **[ELASTICSEARCH_SEARCH_IMPLEMENTATION.md](ELASTICSEARCH_SEARCH_IMPLEMENTATION.md)** - ES implementation details
- **[APEX_INGESTION_GUIDE.md](APEX_INGESTION_GUIDE.md)** - APEX data ingestion
- **[API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)** - API endpoints reference

## Testing

### Test Lab Cohort API ⭐
```bash
python test_lab_cohort_api.py
```

This runs a comprehensive test suite including:
- Health check
- Test names retrieval
- Simple queries
- Compound queries
- Structured filters
- Date-based filtering

## Technology Stack

### Backend
- **Python 3.x** with Flask
- **Elasticsearch** for data storage and search
- **Requests** library for ES communication
- **Custom ES client** with authentication support

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **Recharts** for data visualization ⭐ NEW
- **React Router** for navigation
- **Axios** for API communication
- **Lucide React** for icons

### Data Sources
- **HIS Lab Index**: `his_lab_v2`
- **APEX Lab Index**: `apex_lab_results_v1`
- **Patient Mapping**: `patient_mapping_apex_his`

## Environment Variables

Create a `.env` file in the root directory:

```env
# Elasticsearch Configuration
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=your_password_here

# API Ports
UHID_API_PORT=5001
RESEARCH_API_PORT=5002
LAB_COHORT_API_PORT=5003

# Index Names
HIS_LAB_INDEX=his_lab_v2
APEX_LAB_INDEX=apex_lab_results_v1
MAPPING_INDEX=patient_mapping_apex_his
```

Frontend `.env` in `frontend/` directory:

```env
VITE_UHID_API_URL=http://localhost:5001
VITE_RESEARCH_API_URL=http://localhost:5002
VITE_LAB_COHORT_API_URL=http://localhost:5003
```

## Requirements

### Python Dependencies
```bash
pip install -r requirements.txt
```

Key packages:
- Flask
- Flask-CORS
- python-dotenv
- requests

### Frontend Dependencies
```bash
cd frontend
npm install
```

Key packages:
- react
- react-router-dom
- axios
- recharts ⭐ NEW
- tailwindcss
- lucide-react

## Troubleshooting

### Backend Issues
- **Port conflicts**: Check if ports 5001, 5002, 5003 are available
- **ES connection**: Verify Elasticsearch is running and credentials are correct
- **No results**: Check indexes exist and field mappings are correct

### Frontend Issues
- **API errors**: Ensure backend services are running
- **CORS issues**: Check Flask-CORS configuration
- **Build errors**: Run `npm install` to ensure all dependencies are installed

### Lab Cohort Search Specific ⭐
- **Charts not displaying**: Verify Recharts is installed
- **Query parsing errors**: Check query syntax, use examples as reference
- **No aggregations**: Verify backend returns aggregations in response

For more detailed troubleshooting, see individual guide documents.

## Contributing

When adding new features:
1. Update relevant API endpoints
2. Create/update frontend components
3. Add tests for new functionality
4. Update documentation
5. Add startup scripts if new services are introduced

## License

[Add your license information here]

## Support

For issues or questions, refer to:
- Documentation files listed above
- Backend logs (console output)
- Frontend browser console
- Elasticsearch query logs
