# Quick Start Guide - Lab Results Multi-Level UI

## 🚀 Start Everything (3 Terminals)

### Terminal 1: Lab Results API
```bash
cd "C:\Users\10015706\Desktop\Nandhini\Data Lake\DataLake_ElasticSearch"
.venv\Scripts\activate
cd backend
python lab_results_api_runner.py
```
**URL:** http://localhost:5002

### Terminal 2: UHID Search API (Existing)
```bash
cd "C:\Users\10015706\Desktop\Nandhini\Data Lake\DataLake_ElasticSearch"
.venv\Scripts\activate
cd backend
python uhid_api_runner.py
```
**URL:** http://localhost:5001

### Terminal 3: Frontend
```bash
cd "C:\Users\10015706\Desktop\Nandhini\Data Lake\DataLake_ElasticSearch\frontend"
npm run dev
```
**URL:** http://localhost:5173

---

## 🧪 Test URLs

| Feature | URL | Expected |
|---------|-----|----------|
| Lab Results Landing | http://localhost:5173/lab-results | Test category cards |
| CBP Overview | http://localhost:5173/lab-results/cbp | 2 cards (Trends/Results) |
| CBP Trends | http://localhost:5173/lab-results/cbp/trends | Parameter trends |
| CBP History | http://localhost:5173/lab-results/cbp/history | Date-grouped list |
| CBP Report (Jan 20) | http://localhost:5173/lab-results/cbp/report/2025-01-20 | Single date parameters |
| UHID Search | http://localhost:5173/uhid-search | UHID input form |

---

## 🔗 API Endpoints

### Lab Results API (Port 5002)
```
GET /health
GET /api/lab-results/tests
GET /api/lab-results/<testName>/data
GET /api/lab-results/<testName>/report/<date>
```

### UHID Search API (Port 5001)
```
GET /health
GET /api/uhid/search?uhid=<uhid>
GET /api/test/search?test_name=<name>
GET /api/test/list
```

---

## 📁 Key Files

### Backend
- `backend/lab_results_api.py` - New API server
- `backend/lab_results_api_runner.py` - Runner script
- `backend/uhid_search_api.py` - Existing UHID API

### Frontend - API Layer
- `frontend/src/api/endpoints/labResults.ts` - API client
- `frontend/src/pages/LabResults/hooks/useLabResults.ts` - React Query hooks

### Frontend - Pages
- `frontend/src/pages/LabResults/LabResultsLandingPage.tsx` - Level 1
- `frontend/src/pages/LabResults/TestOverviewPage.tsx` - Level 2
- `frontend/src/pages/LabResults/TrendsDashboardPage.tsx` - Level 3A
- `frontend/src/pages/LabResults/TestHistoryPage.tsx` - Level 3B
- `frontend/src/pages/LabResults/TestDetailPage.tsx` - Level 4

### Frontend - Components
- `frontend/src/pages/LabResults/components/TestCategoryCards.tsx`
- `frontend/src/pages/LabResults/components/TestOverview.tsx`
- `frontend/src/pages/LabResults/components/TrendsDashboard.tsx`
- `frontend/src/pages/LabResults/components/TestHistory.tsx`
- `frontend/src/pages/LabResults/components/TestDetail.tsx`

---

## 🐛 Common Issues

### Frontend shows "Loading..." forever
```bash
# Check backend is running
curl http://localhost:5002/health

# Check CORS
# Already enabled in lab_results_api.py
```

### "Elasticsearch not connected"
```bash
# Verify .env file
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=your_password
```

### No test categories showing
```bash
# Check HIS index has data
curl http://localhost:5002/api/lab-results/tests
```

### Port already in use
```bash
# Windows: Find and kill process
netstat -ano | findstr :5002
taskkill /PID <pid> /F
```

---

## 🧩 Component Hierarchy

```
App
└── BrowserRouter
    ├── /uhid-search → UHIDSearch (UNCHANGED)
    └── /lab-results
        ├── / → LabResultsLandingPage
        │   └── TestCategoryCards
        ├── /:testCode → TestOverviewPage
        │   └── TestOverview
        ├── /:testCode/trends → TrendsDashboardPage
        │   └── TrendsDashboard
        ├── /:testCode/history → TestHistoryPage
        │   └── TestHistory
        └── /:testCode/report/:date → TestDetailPage
            └── TestDetail
```

---

## 📊 Data Flow

```
Elasticsearch → ES Client → Flask API → Axios → React Query → React Component
```

---

## ✅ Verification Checklist

- [ ] Both backend APIs running (ports 5001, 5002)
- [ ] Frontend running (port 5173)
- [ ] Can see test categories at /lab-results
- [ ] Clicking test card navigates to overview
- [ ] Both overview cards work (Trends/History)
- [ ] Trends show graphs and latest values
- [ ] History shows date-grouped instances
- [ ] Clicking date shows parameters for that date only
- [ ] Breadcrumbs work on all levels
- [ ] UHID Search (/uhid-search) still works
- [ ] No console errors

---

## 🎯 Success Indicators

✅ **Test categories load** from real Elasticsearch data  
✅ **Trends page** shows parameter graphs across all dates  
✅ **History page** shows date-grouped test instances  
✅ **Detail page** shows ONLY parameters for selected date  
✅ **UHID Search** completely independent and working  
✅ **No mock data** being used  

---

## 📞 Quick Commands

```bash
# Activate virtual environment
.venv\Scripts\activate

# Start Lab Results API
cd backend && python lab_results_api_runner.py

# Start UHID API
cd backend && python uhid_api_runner.py

# Start Frontend
cd frontend && npm run dev

# Check API health
curl http://localhost:5002/health
curl http://localhost:5001/health

# Test API endpoint
curl http://localhost:5002/api/lab-results/tests
```

---

## 📝 Environment Variables

### Backend (.env)
```bash
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=your_password
LAB_RESULTS_PORT=5002
PORT=5001
```

### Frontend (.env.development)
```bash
VITE_API_URL=http://localhost:5002
```

---

## 🎓 Learning Resources

- **React Query:** https://tanstack.com/query/latest
- **React Router:** https://reactrouter.com/
- **Elasticsearch Python:** https://elasticsearch-py.readthedocs.io/
- **Flask CORS:** https://flask-cors.readthedocs.io/

---

**Last Updated:** January 17, 2026  
**Version:** 1.0  
**Status:** ✅ Implementation Complete - Ready for Testing
