# 🌐 NETWORK DEPLOYMENT GUIDE
## Lab Results Search System - UHID Search & Clinical Research

---

## 📋 Quick Start

### ✅ System is Now Configured for Network Access

**Server Information:**
- **Server Name:** ITD-DESG-1715
- **Network IP:** 172.17.80.1
- **Status:** ✅ All services running and network-accessible

---

## 🔗 Access URLs

### For End Users (Share these links):

#### 🔍 UHID Search Interface
```
http://172.17.80.1:3001/uhid-search
```
- Search patient lab results by UHID
- View HIS and APEX lab data
- Export results

#### 🧬 Clinical Research Interface  
```
http://172.17.80.1:3001/clinical-research
```
- Multi-parameter patient cohort searches
- AND/OR logic support
- Age and gender distribution charts
- Export cohort data

---

## 🛠️ Administrator Setup

### Step 1: Configure Windows Firewall

**Right-click** `CONFIGURE_FIREWALL.bat` and select **"Run as Administrator"**

This will open ports:
- 3001 (Frontend - Both UIs)
- 5001 (UHID Search API)
- 5003 (Clinical Research API)

**OR manually run these commands in Administrator PowerShell:**

```powershell
netsh advfirewall firewall add rule name="Lab Search Frontend" dir=in action=allow protocol=TCP localport=3001
netsh advfirewall firewall add rule name="UHID Search API" dir=in action=allow protocol=TCP localport=5001
netsh advfirewall firewall add rule name="Clinical Research API" dir=in action=allow protocol=TCP localport=5003
```

### Step 2: Verify Services are Running

Run `test_network_access.py` to verify:

```powershell
python test_network_access.py
```

Expected output:
```
✅ UHID Search API: Accessible on network
✅ Clinical Research API: Accessible on network
✅ Frontend: Accessible on network
```

---

## 🚀 Starting the System

### All Services Running:
- ✅ **UHID Search API** (Port 5001)
- ✅ **Clinical Research API** (Port 5003)
- ✅ **Frontend** (Port 3001)

### To Restart Services:

#### Backend APIs:
```powershell
# Already running in separate PowerShell windows
# Check with: netstat -ano | findstr ":5001 :5003"
```

#### Frontend:
```powershell
cd frontend
npm run dev
```

---

## 👥 User Instructions

Share these instructions with your team:

### How to Access:

1. **Make sure you're on the same network** as the server (ITD-DESG-1715)

2. **Open your web browser** (Chrome, Edge, Firefox)

3. **Navigate to one of these URLs:**
   - UHID Search: `http://172.17.80.1:3001/uhid-search`
   - Clinical Research: `http://172.17.80.1:3001/clinical-research`

4. **No login required** - Start searching immediately!

### UHID Search Features:
- Search by patient UHID (8 or 10 digits)
- View all lab results from HIS and APEX systems
- Filter by date range
- Export results to Excel

### Clinical Research Features:
- Search by lab parameter values (e.g., "HbA1c = 11.4")
- **AND logic:** Find patients matching ALL criteria
- **OR logic:** Find patients matching ANY criteria
- Support for multiple parameters
- View patient demographics and lab history
- Export cohort data

---

## 🔧 Troubleshooting

### Issue: "Can't connect to http://172.17.80.1:3001"

**Solutions:**
1. ✅ Verify firewall rules are configured (run `CONFIGURE_FIREWALL.bat` as Admin)
2. ✅ Check services are running: `netstat -ano | findstr ":3001 :5001 :5003"`
3. ✅ Verify you're on the same network as the server
4. ✅ Try pinging the server: `ping 172.17.80.1`

### Issue: "API Connection Failed"

**Solutions:**
1. ✅ Check backend APIs are running
2. ✅ Verify firewall allows ports 5001 and 5003
3. ✅ Check backend logs for errors

### Issue: "Slow Performance"

**Solutions:**
1. ✅ Check network bandwidth
2. ✅ Reduce date range in searches
3. ✅ Use more specific search criteria

---

## 📊 System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Network Users                        │
│          (Any device on 172.17.80.x network)           │
└──────────────────────┬──────────────────────────────────┘
                       │
                       │ http://172.17.80.1:3001
                       │
┌──────────────────────▼──────────────────────────────────┐
│              Frontend (Vite + React)                     │
│                   Port 3001                             │
│  Routes:                                                │
│    /uhid-search         → UHID Search UI                │
│    /clinical-research   → Clinical Research UI          │
└────────────┬─────────────────────────┬──────────────────┘
             │                         │
             │ API Calls               │ API Calls
             │                         │
┌────────────▼──────────┐  ┌──────────▼─────────────────┐
│  UHID Search API      │  │ Clinical Research API       │
│    Port 5001          │  │      Port 5003              │
│  - Patient Search     │  │  - Cohort Search            │
│  - HIS/APEX Data      │  │  - AND/OR Logic             │
│  - Patient Mapping    │  │  - Demographics             │
└────────────┬──────────┘  └──────────┬─────────────────┘
             │                        │
             └────────┬───────────────┘
                      │
          ┌───────────▼────────────┐
          │   Elasticsearch        │
          │   172.17.88.216:9200  │
          │   Indices:             │
          │   - his_lab_v2         │
          │   - apex_lab_results_v1│
          │   - patient_mapping    │
          └────────────────────────┘
```

---

## 🔒 Security Notes

- ⚠️ System is accessible to anyone on the network
- ⚠️ No authentication/authorization currently implemented
- ⚠️ HTTPS not configured (HTTP only)
- ✅ Network firewall provides perimeter security
- ✅ Elasticsearch requires authentication

**For Production:**
- Implement user authentication
- Configure HTTPS/SSL
- Add role-based access control
- Enable audit logging

---

## 📞 Support

**Server Administrator:** (Your contact info)
**Server Location:** ITD-DESG-1715 (172.17.80.1)

**For Issues:**
1. Check if services are running
2. Verify network connectivity
3. Review troubleshooting section
4. Contact administrator

---

## ✅ Current Configuration Summary

| Component | Status | Port | Network URL |
|-----------|--------|------|-------------|
| Frontend | ✅ Running | 3001 | http://172.17.80.1:3001 |
| UHID API | ✅ Running | 5001 | http://172.17.80.1:5001 |
| Clinical API | ✅ Running | 5003 | http://172.17.80.1:5003 |
| Elasticsearch | ✅ Connected | 9200 | 172.17.88.216:9200 |

**Last Updated:** January 9, 2026
**Configuration:** Network deployment complete ✅
