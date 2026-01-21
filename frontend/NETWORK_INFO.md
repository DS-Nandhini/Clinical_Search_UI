# Network Access Configuration

## Current Configuration

**Backend API URL:** `http://10.10.15.4:5001`
**Frontend URL:** `http://10.10.15.4:3001`

## Environment Variable

The frontend `.env` file contains:
```
VITE_API_URL=http://10.10.15.4:5001
```

## How to Access from Other Computers

1. **From this computer (local):**
   - Frontend: http://localhost:3001
   - Backend: http://localhost:5001

2. **From other computers on the network:**
   - Frontend: http://10.10.15.4:3001
   - Backend API: http://10.10.15.4:5001

## Troubleshooting

If you get "connection refused" errors when accessing from another computer:

1. **Restart the frontend** to pick up environment variables:
   ```powershell
   # Stop all Node processes
   Stop-Process -Name "node" -Force
   
   # Restart frontend
   cd frontend
   npm run dev
   ```

2. **Check Windows Firewall:**
   ```powershell
   # Allow port 5001 (backend)
   New-NetFirewallRule -DisplayName "Lab Search Backend" -Direction Inbound -LocalPort 5001 -Protocol TCP -Action Allow
   
   # Allow port 3001 (frontend)
   New-NetFirewallRule -DisplayName "Lab Search Frontend" -Direction Inbound -LocalPort 3001 -Protocol TCP -Action Allow
   ```

3. **Verify backend is listening on all interfaces:**
   ```powershell
   netstat -ano | findstr ":5001"
   # Should show: TCP  0.0.0.0:5001
   ```

## Testing Backend

Test backend from any computer on the network:
```powershell
curl http://10.10.15.4:5001/
```

Test a search query:
```powershell
curl "http://10.10.15.4:5001/api/lab/search?uhid=20963414"
```
