# UHID Lab Search Application - Complete Setup and Usage Guide

## Overview
This application provides a unified search interface for lab results from both HIS and Apex systems using UHID.

**Key Features:**
- Single search box for UHID entry
- Automatic detection of HIS (8 digits) vs Apex (10 digits) UHID
- Patient mapping between HIS and Apex systems
- Displays lab results from both systems in separate tables
- Real-time Elasticsearch queries (no mock data)

---

## Architecture

### Data Flow
```
User Input (UHID)
    ↓
Frontend Validation
    ↓
Backend API (/api/uhid/search)
    ↓
Elasticsearch Queries:
    - Check patient_mapping_apex_his for cross-system mapping
    - Query his_lab_v2 for HIS results
    - Query apex_lab_v1 for Apex results
    ↓
Combined Response
    ↓
Display Results in UI
```

### Tech Stack
- **Frontend:** React + TypeScript + Vite
- **Backend:** Python Flask
- **Database:** Elasticsearch 8.x
- **Elasticsearch Client:** Custom requests-based client (es_client.py)

---

## Prerequisites

### 1. Python Environment
```powershell
# Ensure Python 3.9+ is installed
python --version

# Virtual environment should already exist at .venv
# If not, create it:
python -m venv .venv
```

### 2. Node.js Environment
```powershell
# Ensure Node.js 16+ is installed
node --version
npm --version
```

### 3. Elasticsearch Configuration
Create/update `.env` file in the root directory:

```env
# Elasticsearch Configuration
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=your_password_here

# Flask Configuration
PORT=5001
FLASK_SECRET_KEY=your-secret-key-here
```

**Required Elasticsearch Indexes:**
- `his_lab_v2` - HIS lab results (8-digit UHID)
- `apex_lab_v1` - Apex lab results (10-digit UHID)
- `patient_mapping_apex_his` - Patient mapping (apex_uhid ↔ his_uhid)

---

## Installation

### Backend Setup
```powershell
# Activate virtual environment
.venv\Scripts\Activate.ps1

# Install Python dependencies
pip install flask flask-cors python-dotenv requests urllib3
```

### Frontend Setup
```powershell
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Return to root
cd ..
```

---

## Running the Application

### Option 1: Manual Startup (Recommended for Development)

#### Terminal 1: Start Backend
```powershell
# Activate virtual environment
.venv\Scripts\Activate.ps1

# Run backend
python backend/uhid_search_api.py
```

Backend will start on: **http://localhost:5001**

#### Terminal 2: Start Frontend
```powershell
cd frontend
npm run dev
```

Frontend will start on: **http://localhost:5173**

### Option 2: Using PowerShell Scripts

#### Start Backend Only
```powershell
.\scripts\start_uhid_backend.ps1
```

#### Start Frontend Only
```powershell
cd frontend
npm run dev
```

---

## Usage Guide

### 1. Open Application
Navigate to: **http://localhost:5173**

### 2. Enter UHID
- **8 digits** (e.g., `12345678`) → Searches HIS system first
- **10 digits** (e.g., `1234567890`) → Searches Apex system first

### 3. View Results

**Patient Details Section:**
- Shows both HIS UHID and Apex UHID (if mapping exists)
- Indicates whether patient mapping was found

**HIS Lab Results Table:**
- Blue header
- Shows all lab results from HIS system
- Displays: Date, Patient, Test, Parameter, Result, Unit, Reference, Normal/Abnormal

**Apex Lab Results Table:**
- Orange header
- Shows all lab results from Apex system
- Same columns as HIS table

---

## API Documentation

### Endpoint: UHID Search
**URL:** `GET /api/uhid/search`

**Query Parameters:**
- `uhid` (required): 8-digit or 10-digit UHID

**Example Request:**
```bash
curl "http://localhost:5001/api/uhid/search?uhid=12345678"
```

**Response Format:**
```json
{
  "patientDetails": {
    "hisUhid": "12345678",
    "apexUhid": "1234567890"
  },
  "hisLabResults": [
    {
      "uhid": "12345678",
      "patient_name": "John Doe",
      "age": "45",
      "sex": "M",
      "item_name": "Complete Blood Count",
      "parameter_name": "Hemoglobin",
      "result": "14.5",
      "unit_name": "g/dL",
      "result_datetime": "2024-01-15T10:30:00",
      "reference_range": "13-17",
      "normal": "Y"
    }
  ],
  "apexLabResults": [...],
  "summary": {
    "searchedUhid": "12345678",
    "searchedType": "HIS",
    "totalHisResults": 25,
    "totalApexResults": 18,
    "hasMapping": true
  }
}
```

**Error Response:**
```json
{
  "error": "Invalid UHID format",
  "message": "UHID must be 8 digits (HIS) or 10 digits (Apex)"
}
```

---

## Backend Logic Details

### Case 1: 8-Digit UHID (HIS)
1. Validate UHID (8 digits)
2. Query `his_lab_v2` using HIS UHID
3. Query `patient_mapping_apex_his` to find Apex UHID
4. If Apex UHID exists, query `apex_lab_v1`
5. Return combined results

### Case 2: 10-Digit UHID (Apex)
1. Validate UHID (10 digits)
2. Query `apex_lab_v1` using Apex UHID
3. Query `patient_mapping_apex_his` to find HIS UHID
4. If HIS UHID exists, query `his_lab_v2`
5. Return combined results

### Elasticsearch Query Structure
```python
# UHID exact match query
query = {
    "query": {
        "term": {
            "uhid.keyword": uhid  # Exact match on keyword field
        }
    },
    "sort": [
        {"result_datetime": {"order": "desc"}}  # Latest results first
    ]
}

# Patient mapping query
mapping_query = {
    "query": {
        "term": {
            "his_uhid.keyword": uhid  # or apex_uhid.keyword
        }
    }
}
```

---

## Troubleshooting

### Backend Issues

**Problem:** Cannot connect to Elasticsearch
```
Solution:
1. Check .env file has correct ELASTIC_HOST, USERNAME, PASSWORD
2. Verify Elasticsearch is running: curl -k https://172.17.88.216:9200
3. Check network connectivity to Elasticsearch server
```

**Problem:** Import errors (elasticsearch module)
```
Solution:
The backend uses custom es_client.py (requests-based), not the official elasticsearch package.
Ensure these are installed: flask, flask-cors, python-dotenv, requests
```

**Problem:** Port 5001 already in use
```
Solution:
Change PORT in .env file or:
python backend/uhid_search_api.py
# Edit the file to use a different port in app.run()
```

### Frontend Issues

**Problem:** Cannot connect to backend
```
Solution:
1. Ensure backend is running on http://localhost:5001
2. Check API_BASE_URL in UHIDSearch.tsx (line 36)
3. Verify CORS is enabled in backend
```

**Problem:** TypeScript errors
```
Solution:
cd frontend
npm install
```

### Data Issues

**Problem:** No results found for valid UHID
```
Solution:
1. Verify UHID exists in Elasticsearch:
   curl -k -u elastic:password https://172.17.88.216:9200/his_lab_v2/_search -H "Content-Type: application/json" -d '{"query":{"term":{"uhid.keyword":"12345678"}}}'

2. Check index names match: his_lab_v2, apex_lab_v1, patient_mapping_apex_his

3. Verify uhid field is indexed as keyword type
```

**Problem:** Patient mapping not working
```
Solution:
1. Check patient_mapping_apex_his index exists
2. Verify it has fields: his_uhid, apex_uhid (both as keyword type)
3. Query mapping index directly to verify data
```

---

## File Structure

```
DataLake_ElasticSearch/
├── backend/
│   ├── es_client.py              # Custom Elasticsearch client
│   ├── uhid_search_api.py        # NEW: UHID search Flask API
│   ├── lab_search_app.py         # Legacy lab search
│   └── main.py                   # FastAPI version (legacy)
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   └── UHIDSearch/       # NEW: UHID search page
│   │   │       ├── UHIDSearch.tsx
│   │   │       └── index.ts
│   │   ├── routes/
│   │   │   └── AppRouter.tsx     # Updated with /uhid-search route
│   │   └── App.tsx
│   └── package.json
├── scripts/
│   └── start_uhid_backend.ps1    # NEW: Backend startup script
├── .env                          # Configuration (create this)
└── UHID_SEARCH_GUIDE.md          # This file
```

---

## Testing

### 1. Health Check
```bash
curl http://localhost:5001/health
```

Expected response:
```json
{
  "status": "healthy",
  "elasticsearch": "connected",
  "cluster": "your_cluster_name"
}
```

### 2. Test HIS UHID (8 digits)
```bash
curl "http://localhost:5001/api/uhid/search?uhid=12345678"
```

### 3. Test Apex UHID (10 digits)
```bash
curl "http://localhost:5001/api/uhid/search?uhid=1234567890"
```

### 4. Test Invalid UHID
```bash
curl "http://localhost:5001/api/uhid/search?uhid=123"
```

Expected: 400 error with validation message

---

## Next Steps / Enhancements

1. **Date Range Filter:** Add date range selection to filter results
2. **Export Functionality:** Export results to Excel/PDF
3. **Advanced Filters:** Filter by test name, parameter, normal/abnormal
4. **Pagination:** Add pagination for large result sets
5. **Authentication:** Add user authentication and authorization
6. **Audit Logging:** Log all searches for compliance
7. **Performance:** Add caching for frequently searched UHIDs
8. **Mobile Responsive:** Improve mobile UI/UX

---

## Support

For issues or questions:
1. Check logs in terminal where backend is running
2. Check browser console for frontend errors (F12)
3. Verify Elasticsearch connectivity and data
4. Review this guide's troubleshooting section

---

## Quick Reference

**Start Backend:**
```powershell
.venv\Scripts\Activate.ps1
python backend/uhid_search_api.py
```

**Start Frontend:**
```powershell
cd frontend
npm run dev
```

**Access Application:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5001
- Health Check: http://localhost:5001/health

**UHID Format:**
- HIS: 8 digits (e.g., 12345678)
- Apex: 10 digits (e.g., 1234567890)
