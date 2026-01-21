"""
Start both UHID and Clinical Research APIs
"""
import subprocess
import sys
import os
import time

backend_dir = os.path.join(os.path.dirname(__file__), 'backend')

print("=" * 60)
print("Starting Clinical Data Lake Services")
print("=" * 60)

# Start UHID API
print("\n[1/2] Starting UHID Search API (Port 5001)...")
uhid_process = subprocess.Popen(
    [sys.executable, 'uhid_api_runner.py'],
    cwd=backend_dir,
    creationflags=subprocess.CREATE_NEW_CONSOLE
)
print(f"✅ UHID API started (PID: {uhid_process.pid})")

time.sleep(3)

# Start Clinical Research API v2
print("\n[2/2] Starting Clinical Research API v2 (Port 5003)...")
clinical_process = subprocess.Popen(
    [sys.executable, 'clinical_research_api_v2.py'],
    cwd=backend_dir,
    creationflags=subprocess.CREATE_NEW_CONSOLE
)
print(f"✅ Clinical Research API v2 started (PID: {clinical_process.pid})")

print("\n" + "=" * 60)
print("Services Started Successfully!")
print("=" * 60)
print("\n🔗 Endpoints:")
print("   UHID Search API:        http://localhost:5001")
print("   Clinical Research API:  http://localhost:5003")
print("\n⏱️  Please wait 20-30 seconds for APIs to fully initialize...")
print("    (Patient mapping preload takes ~15 seconds)")
print("\n" + "=" * 60)
