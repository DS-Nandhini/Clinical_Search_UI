"""
Check if AIGG20004839 is in HbA1c = 11.4 results
"""

import requests
import json

API_URL = "http://localhost:5003/api/clinical/cohort-search"

def search_for_patient_in_hba1c():
    """Search all pages to find the patient"""
    
    print("Searching for AIGG20004839 in HbA1c=11.4 results...")
    print("-" * 60)
    
    payload = {
        "criteria": [
            {"parameter": "HbA1c", "value": "11.4"}
        ],
        "page": 1,
        "limit": 540  # Get all 540 patients
    }
    
    try:
        response = requests.post(API_URL, json=payload, timeout=30)
        
        if response.status_code != 200:
            print(f"❌ ERROR: Status {response.status_code}")
            return
        
        data = response.json()
        results = data.get('results', [])
        
        print(f"Retrieved {len(results)} patients")
        
        # Check for target patient
        for patient in results:
            uhid = patient.get('uhid', '')
            if 'AIGG20004839' in uhid or uhid == 'AIGG20004839':
                print(f"\n✅ Found AIGG20004839 in HbA1c results!")
                print(f"   Name: {patient.get('patient_name', 'N/A')}")
                print(f"   Age: {patient.get('age', 'N/A')}")
                print(f"   Gender: {patient.get('gender', 'N/A')}")
                print(f"   Results:")
                for result in patient.get('results', []):
                    print(f"     - {result['parameter']}: {result['value']} [{result['source']}] on {result.get('date', 'N/A')}")
                return True
        
        print(f"\n❌ AIGG20004839 NOT found in HbA1c=11.4 results")
        print(f"   This means the patient doesn't have HbA1c = 11.4 in the database")
        print(f"   Or the UHID format is different")
        print(f"\n   Checking if similar UHIDs exist:")
        for patient in results:
            uhid = patient.get('uhid', '')
            if 'AIGG2000' in uhid:
                print(f"     {uhid}")
        
        return False
                
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

if __name__ == "__main__":
    search_for_patient_in_hba1c()
