"""
Search with larger page size to find AIGG20004839
"""

import requests
import json

API_URL = "http://localhost:5003/api/clinical/cohort-search"

payload = {
    "criteria": [
        {"parameter": "HBA1C", "value": "11.4"},
        {"parameter": "TOTAL BILIRUBIN", "value": "0.5"}
    ],
    "operator": "AND",
    "page": 1,
    "limit": 300  # Get all 277 patients
}

response = requests.post(API_URL, json=payload, timeout=30)

if response.status_code == 200:
    data = response.json()
    results = data.get('results', [])
    
    print(f"Total patients: {data.get('cohortCount')}")
    print(f"Retrieved: {len(results)}")
    print()
    
    found = False
    for patient in results:
        uhid = patient.get('uhid', '')
        if 'AIGG20004839' in uhid or uhid == 'AIGG20004839':
            found = True
            print(f"✅ FOUND: {uhid}")
            print(f"   Name: {patient.get('patient_name')}")
            print(f"   Tests:")
            for result in patient.get('results', []):
                print(f"     {result['parameter']}: {result['value']} on {result.get('date')}")
            break
    
    if not found:
        print("❌ NOT FOUND in 277 results")
        print("\nChecking UHID formats:")
        aigg_patients = [p for p in results if p.get('uhid', '').startswith('AIGG')]
        numeric_patients = [p for p in results if p.get('uhid', '').isdigit()]
        
        print(f"  AIGG format: {len(aigg_patients)}")
        print(f"  Numeric format: {len(numeric_patients)}")
        
        if aigg_patients:
            print(f"\n  Sample AIGG patients:")
            for p in aigg_patients[:5]:
                print(f"    {p.get('uhid')}")
else:
    print(f"Error: {response.status_code}")
