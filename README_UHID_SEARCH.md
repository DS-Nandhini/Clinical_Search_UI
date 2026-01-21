# 🏥 UHID Lab Search Application

## Overview
A unified lab results search application that queries Elasticsearch for HIS and Apex lab data based on UHID.

## 🎯 Quick Start (3 Steps)

### 1. Configure Environment
Create `.env` file in root directory:
```env
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=your_password
PORT=5001
```

### 2. Start Backend (Terminal 1)
```powershell
.venv\Scripts\Activate.ps1
python backend/uhid_search_api.py
```
✅ Backend running at: http://localhost:5001

### 3. Start Frontend (Terminal 2)
```powershell
cd frontend
npm run dev
```
✅ Frontend running at: http://localhost:5173

## 📋 Features

- ✅ Single input box for UHID search
- ✅ Automatic detection: 8 digits (HIS) or 10 digits (Apex)
- ✅ Patient mapping between HIS and Apex systems
- ✅ Combined results from both systems
- ✅ Separate color-coded tables (HIS = Blue, Apex = Orange)
- ✅ Real-time input validation
- ✅ No mock data - all real Elasticsearch queries

## 🔍 How It Works

**Search Flow:**
```
Enter UHID → Frontend Validation → Backend API → Elasticsearch Queries → Display Results
```

**8-digit UHID (HIS):**
1. Query HIS lab results
2. Check patient mapping for Apex UHID
3. Query Apex lab results (if mapping exists)
4. Return combined results

**10-digit UHID (Apex):**
1. Query Apex lab results
2. Check patient mapping for HIS UHID
3. Query HIS lab results (if mapping exists)
4. Return combined results

## 📊 Elasticsearch Indexes

| Index | Purpose | UHID Format |
|-------|---------|-------------|
| `his_lab_v2` | HIS lab results | 8 digits |
| `apex_lab_v1` | Apex lab results | 10 digits |
| `patient_mapping_apex_his` | Patient mapping | Both |

## 🧪 Testing

### Test Backend Health
```powershell
curl http://localhost:5001/health
```

### Test UHID Search
```powershell
curl "http://localhost:5001/api/uhid/search?uhid=12345678"
```

### Run Automated Tests
```powershell
python test_uhid_api.py
```

## 📁 Key Files

| File | Purpose |
|------|---------|
| `backend/uhid_search_api.py` | Flask API backend |
| `frontend/src/pages/UHIDSearch/UHIDSearch.tsx` | React UI component |
| `QUICKSTART_UHID.md` | 60-second quick start |
| `UHID_SEARCH_GUIDE.md` | Complete documentation |
| `IMPLEMENTATION_SUMMARY.md` | Architecture details |
| `test_uhid_api.py` | API testing script |

## 🔧 Tech Stack

- **Backend:** Python Flask
- **Frontend:** React + TypeScript + Vite
- **Database:** Elasticsearch 8.x
- **Authentication:** Basic auth (configurable)

## 📞 Troubleshooting

**Backend won't start?**
- Check `.env` file exists with correct credentials
- Ensure virtual environment is activated
- Verify Elasticsearch is accessible

**No results found?**
- Verify UHID exists in Elasticsearch
- Check UHID format (8 or 10 digits only)
- Test Elasticsearch connectivity

**Frontend errors?**
- Ensure backend is running on port 5001
- Check browser console (F12) for errors
- Verify npm dependencies installed

## 📚 Documentation

For detailed information, see:
- **Quick Start:** `QUICKSTART_UHID.md`
- **Complete Guide:** `UHID_SEARCH_GUIDE.md`
- **Architecture:** `IMPLEMENTATION_SUMMARY.md`

## 🎯 Example Usage

1. Open http://localhost:5173
2. Enter UHID: `12345678` (8 digits for HIS) or `1234567890` (10 digits for Apex)
3. Click "Search"
4. View patient details and lab results from both systems

## ✨ What's Next?

Enhancements you can add:
- Date range filtering
- Export to Excel/PDF
- Advanced search filters
- Patient demographics
- Authentication/Authorization
- Audit logging

---

**Built with ❤️ for efficient lab data access**
