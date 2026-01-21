# 🚀 GETTING STARTED - UHID Lab Search

## ⏱️ 2-Minute Setup

### Step 1: Verify Prerequisites ✓

```powershell
# Check Python
python --version
# Expected: Python 3.9 or higher

# Check Node.js
node --version
# Expected: Node.js 16 or higher

# Check virtual environment exists
ls .venv
# Should see Scripts/ folder
```

### Step 2: Configure Elasticsearch 📝

Create `.env` file in root directory:

```env
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=YOUR_PASSWORD_HERE
PORT=5001
```

**Replace `YOUR_PASSWORD_HERE` with actual password!**

### Step 3: Start Backend 🖥️

**Option A: Using Batch File (Easiest)**
```cmd
start_uhid_backend.bat
```

**Option B: Using PowerShell**
```powershell
.venv\Scripts\Activate.ps1
python backend\uhid_search_api.py
```

✅ Backend will start at: http://localhost:5001

**Verify backend is running:**
```powershell
curl http://localhost:5001/health
```

Expected response:
```json
{
  "status": "healthy",
  "elasticsearch": "connected"
}
```

### Step 4: Start Frontend 🎨

**In a NEW terminal:**

**Option A: Using Batch File (Easiest)**
```cmd
start_uhid_frontend.bat
```

**Option B: Using npm**
```powershell
cd frontend
npm run dev
```

✅ Frontend will start at: http://localhost:5173

Browser should open automatically. If not, manually open: http://localhost:5173

---

## 🎯 Your First Search

### Test with 8-digit UHID (HIS)
1. In the UI, enter: `12345678` (replace with real HIS UHID)
2. Click "Search"
3. You should see:
   - Patient details (HIS UHID, and Apex UHID if mapping exists)
   - HIS lab results in blue table
   - Apex lab results in orange table (if mapping exists)

### Test with 10-digit UHID (Apex)
1. Enter: `1234567890` (replace with real Apex UHID)
2. Click "Search"
3. Results will show both Apex and HIS data (if mapped)

---

## 🧪 Quick Tests

### Test 1: Backend Health
```powershell
curl http://localhost:5001/health
```

Expected: `"status": "healthy"`

### Test 2: API Search
```powershell
curl "http://localhost:5001/api/uhid/search?uhid=12345678"
```

Expected: JSON with patientDetails, hisLabResults, apexLabResults

### Test 3: Automated Tests
```powershell
python test_uhid_api.py
```

This will prompt you for test UHIDs and validate all functionality.

---

## ❌ Troubleshooting

### Backend Issues

**Problem: "ModuleNotFoundError: No module named 'flask'"**
```powershell
.venv\Scripts\Activate.ps1
pip install flask flask-cors python-dotenv requests
```

**Problem: "Elasticsearch connection error"**
- Check `.env` file exists and has correct credentials
- Verify Elasticsearch is running:
  ```powershell
  curl -k https://172.17.88.216:9200
  ```
- Check network connectivity to ES server

**Problem: "Port 5001 already in use"**
- Stop other processes using port 5001
- Or change PORT in `.env` file

### Frontend Issues

**Problem: "npm: command not found"**
- Install Node.js from https://nodejs.org
- Restart terminal after installation

**Problem: "Cannot find module '@pages/UHIDSearch'"**
```powershell
cd frontend
npm install
```

**Problem: "Network Error" when searching**
- Ensure backend is running on http://localhost:5001
- Check browser console (F12) for detailed errors

### No Results Found

**Problem: Valid UHID returns no results**

1. **Verify UHID exists in Elasticsearch:**
   ```powershell
   curl -k -u elastic:password "https://172.17.88.216:9200/his_lab_v2/_search" -H "Content-Type: application/json" -d '{"query":{"term":{"uhid.keyword":"12345678"}}}'
   ```

2. **Check index names:**
   - Backend expects: `his_lab_v2`, `apex_lab_v1`, `patient_mapping_apex_his`
   - If your indexes have different names, update them in `backend/uhid_search_api.py` (lines 27-29)

3. **Verify field mapping:**
   - UHID field must be indexed as `keyword` type
   - Check mapping:
     ```powershell
     curl -k -u elastic:password "https://172.17.88.216:9200/his_lab_v2/_mapping"
     ```

---

## 📋 Checklist

Before searching:
- [ ] .env file created with correct credentials
- [ ] Virtual environment activated
- [ ] Backend running (check http://localhost:5001/health)
- [ ] Frontend running (check http://localhost:5173)
- [ ] Elasticsearch accessible and contains data
- [ ] You have a valid UHID to test with

---

## 🎬 Complete Example Session

```powershell
# Terminal 1 - Backend
PS> cd "C:\Users\...\DataLake_ElasticSearch"
PS> .venv\Scripts\Activate.ps1
(.venv) PS> python backend\uhid_search_api.py
# Backend starts...
# INFO: Connected to Elasticsearch cluster: my_cluster
# * Running on http://0.0.0.0:5001

# Terminal 2 - Frontend
PS> cd "C:\Users\...\DataLake_ElasticSearch\frontend"
PS> npm run dev
# Frontend starts...
# ➜  Local:   http://localhost:5173/

# Browser - Test
# 1. Open: http://localhost:5173
# 2. Enter UHID: 12345678
# 3. Click Search
# 4. View results!
```

---

## 📖 Next Steps

Once you have it running:

1. **Read the guides:**
   - `QUICKSTART_UHID.md` - Quick reference
   - `UHID_SEARCH_GUIDE.md` - Complete guide
   - `IMPLEMENTATION_SUMMARY.md` - Technical details

2. **Customize:**
   - Update colors/styling in `UHIDSearch.tsx`
   - Add date filters
   - Add export functionality

3. **Deploy:**
   - Set up production Elasticsearch
   - Add authentication
   - Deploy to web server

---

## 🆘 Still Need Help?

1. Check log output in backend terminal for errors
2. Open browser console (F12) for frontend errors
3. Run diagnostic: `python test_uhid_api.py`
4. Review troubleshooting section above

---

## ✅ Success Indicators

You'll know everything is working when:
- ✅ Backend shows "Connected to Elasticsearch cluster"
- ✅ Frontend loads without errors at http://localhost:5173
- ✅ Health check returns `"status": "healthy"`
- ✅ Searching a valid UHID returns lab results
- ✅ Patient mapping shows both HIS and Apex UHIDs (if mapping exists)

---

**🎉 Congratulations! You're ready to search lab results!**

Happy searching! 🔍
