"""
Network Access Configuration Test
Tests if services are accessible via network IP
"""

import requests
import socket

# Get server details
SERVER_IP = "172.17.80.1"

print("=" * 80)
print("NETWORK ACCESSIBILITY TEST")
print("=" * 80)
print(f"\nServer IP: {SERVER_IP}")
print(f"Server Hostname: {socket.gethostname()}")
print()

# Test 1: UHID Search API
print("1. Testing UHID Search API...")
print(f"   URL: http://{SERVER_IP}:5001/health")
try:
    response = requests.get(f"http://{SERVER_IP}:5001/health", timeout=5)
    if response.status_code == 200:
        print(f"   ✅ Status: {response.status_code} - Accessible on network")
    else:
        print(f"   ⚠️  Status: {response.status_code}")
except Exception as e:
    print(f"   ❌ Error: {e}")

# Test 2: Clinical Research API
print("\n2. Testing Clinical Research API...")
print(f"   URL: http://{SERVER_IP}:5003/api/clinical/health")
try:
    response = requests.get(f"http://{SERVER_IP}:5003/api/clinical/health", timeout=5)
    if response.status_code == 200:
        print(f"   ✅ Status: {response.status_code} - Accessible on network")
    else:
        print(f"   ⚠️  Status: {response.status_code}")
except Exception as e:
    print(f"   ❌ Error: {e}")

# Test 3: Frontend
print("\n3. Testing Frontend (Both UIs)...")
print(f"   URL: http://{SERVER_IP}:3001")
try:
    response = requests.get(f"http://{SERVER_IP}:3001", timeout=5)
    if response.status_code == 200:
        print(f"   ✅ Status: {response.status_code} - Accessible on network")
    else:
        print(f"   ⚠️  Status: {response.status_code}")
except Exception as e:
    print(f"   ❌ Error: {e}")

print("\n" + "=" * 80)
print("NETWORK ACCESS URLs FOR OTHER USERS")
print("=" * 80)
print(f"""
📱 Share these URLs with your team:

🔍 UHID Search Interface:
   http://{SERVER_IP}:3001/uhid-search

🧬 Clinical Research Interface:
   http://{SERVER_IP}:3001/clinical-research

📡 Backend APIs (for developers):
   - UHID API:      http://{SERVER_IP}:5001
   - Clinical API:  http://{SERVER_IP}:5003

⚠️  IMPORTANT NOTES:
   1. All users must be on the same network as this server
   2. Windows Firewall must allow inbound connections on ports 3001, 5001, 5003
   3. If users cannot connect, run these commands as Administrator:
   
      netsh advfirewall firewall add rule name="Lab Search Frontend" dir=in action=allow protocol=TCP localport=3001
      netsh advfirewall firewall add rule name="UHID Search API" dir=in action=allow protocol=TCP localport=5001
      netsh advfirewall firewall add rule name="Clinical Research API" dir=in action=allow protocol=TCP localport=5003

""")
print("=" * 80)
