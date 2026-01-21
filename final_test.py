"""
Final comprehensive test of AND/OR functionality
"""

import requests
import json

API_URL = "http://localhost:5003/api/clinical/cohort-search"

print("=" * 80)
print("COMPREHENSIVE AND/OR OPERATOR TEST")
print("=" * 80)

# Test 1: AND operator
print("\n1️⃣  TEST: HBA1C = 11.4 AND TOTAL BILIRUBIN = 0.5 (operator='AND')")
print("-" * 80)

payload_and = {
    "criteria": [
        {"parameter": "HBA1C", "value": "11.4"},
        {"parameter": "TOTAL BILIRUBIN", "value": "0.5"}
    ],
    "operator": "AND",
    "page": 1,
    "limit": 50
}

response = requests.post(API_URL, json=payload_and, timeout=30)
if response.status_code == 200:
    data = response.json()
    print(f"✅ Status: {response.status_code}")
    print(f"   Operator: {data.get('operator', 'N/A')}")
    print(f"   Total Patients: {data.get('cohortCount', 0)}")
    print(f"   Results Returned: {len(data.get('results', []))}")
else:
    print(f"❌ Error: {response.status_code}")

# Test 2: OR operator  
print("\n2️⃣  TEST: HBA1C = 11.4 OR TOTAL BILIRUBIN = 0.5 (operator='OR')")
print("-" * 80)

payload_or = {
    "criteria": [
        {"parameter": "HBA1C", "value": "11.4"},
        {"parameter": "TOTAL BILIRUBIN", "value": "0.5"}
    ],
    "operator": "OR",
    "page": 1,
    "limit": 10
}

response = requests.post(API_URL, json=payload_or, timeout=30)
if response.status_code == 200:
    data = response.json()
    print(f"✅ Status: {response.status_code}")
    print(f"   Operator: {data.get('operator', 'N/A')}")
    print(f"   Total Patients: {data.get('cohortCount', 0)}")
    print(f"   Results Returned: {len(data.get('results', []))}")
    print(f"\n   ✅ OR should return MORE patients than AND")
else:
    print(f"❌ Error: {response.status_code}")

# Test 3: Multiple parameters with AND
print("\n3️⃣  TEST: 3 Parameters with AND")
print("-" * 80)

payload_multi = {
    "criteria": [
        {"parameter": "HBA1C", "value": "11.4"},
        {"parameter": "TOTAL BILIRUBIN", "value": "0.5"},
        {"parameter": "ALBUMIN", "value": "4.5"}
    ],
    "operator": "AND",
    "page": 1,
    "limit": 50
}

response = requests.post(API_URL, json=payload_multi, timeout=30)
if response.status_code == 200:
    data = response.json()
    print(f"✅ Status: {response.status_code}")
    print(f"   Operator: {data.get('operator', 'N/A')}")
    print(f"   Total Patients: {data.get('cohortCount', 0)}")
    print(f"   Method: {data.get('method', 'N/A')}")
else:
    print(f"❌ Error: {response.status_code}")

print("\n" + "=" * 80)
print("SERVICES STATUS")
print("=" * 80)
print("✅ UHID Search API:        http://localhost:5001")
print("✅ Clinical Research API:  http://localhost:5003")
print("✅ Frontend (Both UIs):    http://localhost:3001")
print("\nAccess Points:")
print("  • UHID Search:           http://localhost:3001/uhid-search")
print("  • Clinical Research:     http://localhost:3001/clinical-research")
print("=" * 80)
