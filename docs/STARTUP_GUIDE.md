# Lab Search Application - Startup Guide

## Quick Start Options

### Option 1: Double-Click Batch File (Easiest)
1. **Double-click** `start_both.bat` in Windows Explorer
2. Two command windows will open (Backend and Frontend)
3. Wait ~10 seconds for both to start
4. Open browser: http://localhost:3001

### Option 2: PowerShell Script (Recommended)
1. **Right-click** `START_APPLICATION.ps1`
2. Select **"Run with PowerShell"**
3. Two PowerShell windows will open
4. Open browser: http://localhost:3001

### Option 3: Manual Start (VS Code)
1. Open two terminals in VS Code
2. **Terminal 1 (Backend):**
   ```powershell
   .\.venv\Scripts\Activate.ps1
   python lab_search_app.py
   ```
3. **Terminal 2 (Frontend):**
   ```powershell
   cd frontend
   npm run dev
   ```

### Option 4: Individual Services
- **Backend only:** Double-click `start_backend.bat`
- **Frontend only:** Double-click `start_frontend.bat`

---

## After System Restart / VS Code Close

### Why do services stop?
- Flask backend and Vite frontend run as **foreground processes**
- When you close VS Code or terminals, processes are terminated
- System restart kills all processes

### Solutions to Auto-Start:

#### A. Create Desktop Shortcuts (Quick Fix)
1. Right-click `start_both.bat` → **Send to → Desktop (create shortcut)**
2. Double-click shortcut after every restart
3. Minimize the windows (don't close)

#### B. Windows Startup Folder (Auto-start on Boot)
1. Press `Win + R`, type: `shell:startup`, press Enter
2. Create shortcut to `start_both.bat` in this folder
3. Services will auto-start when Windows boots

#### C. VS Code Tasks (Auto-start in VS Code)
Already configured in `.vscode/tasks.json`:
- Press `Ctrl + Shift + B` → Select "Start Lab Search (Backend + Frontend)"

#### D. Production Setup (Always Running)
For production deployment, use:
- **Windows Service** (NSSM - Non-Sucking Service Manager)
- **Docker Containers** with restart policies
- **Process Manager** (PM2 for Node.js)

---

## Common Issues

### Issue: "Port 5001 already in use"
**Solution:** Kill existing process
```powershell
# Find process using port 5001
netstat -ano | findstr :5001
# Kill the process (replace PID with actual number)
taskkill /PID <PID> /F
```

### Issue: "Port 3001 already in use"
**Solution:** Frontend will auto-select next available port (3002, 3003, etc.)

### Issue: "Elasticsearch connection failed"
**Solution:** Check if Elasticsearch is running
```powershell
# Test connection
.\.venv\Scripts\python.exe test_es_simple.py
```

---

## Service URLs

| Service | URL | Purpose |
|---------|-----|---------|
| **Frontend** | http://localhost:3001 | User interface |
| **Backend** | http://localhost:5001 | API server |
| **Health Check** | http://localhost:5001/health | System status |
| **Elasticsearch** | https://172.17.88.216:9200 | Database |

---

## Stop Services

### Option 1: Close Windows
- Simply close the command/PowerShell windows

### Option 2: Kill by Port
```powershell
# Kill backend (port 5001)
netstat -ano | findstr :5001
taskkill /PID <PID> /F

# Kill frontend (port 3001)
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### Option 3: Kill All Python/Node
```powershell
# Stop all Python processes (CAUTION: affects all Python apps)
taskkill /IM python.exe /F

# Stop all Node processes (CAUTION: affects all Node apps)
taskkill /IM node.exe /F
```

---

## Tips

1. **Minimize, don't close** - Keep terminal windows minimized instead of closing
2. **Use Task Manager** - Pin Task Manager to monitor services
3. **Check logs** - Terminal windows show real-time logs for debugging
4. **Bookmark frontend** - Add http://localhost:3001 to browser favorites

---

## Need Help?

- Backend logs: Check the Flask terminal window
- Frontend logs: Check the Vite terminal window
- Elasticsearch status: Run `test_es_simple.py`
