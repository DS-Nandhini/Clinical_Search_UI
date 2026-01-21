"""
Debug script to test individual parameters
"""

import requests
import json

API_URL = "http://localhost:5003/api/clinical/cohort-search"

def test_single_parameter(param_name, value):
    """Test with a single parameter"""
    
    print(f"\nTesting: {param_name} = {value}")
    print("-" * 60)
    
    payload = {
        "criteria": [
            {"parameter": param_name, "value": value}
        ],
        "page": 1,
        "limit": 10
    }
    
    try:
        response = requests.post(API_URL, json=payload, timeout=30)
        
        if response.status_code != 200:
            print(f"❌ ERROR: Status {response.status_code}")
            print(response.text)
            return
        
        data = response.json()
        count = data.get('cohortCount', 0)
        results = data.get('results', [])
        
        print(f"✅ Found {count} patients")
        print(f"   Results in page: {len(results)}")
        
        # Check for target patient
        found = False
        for patient in results:
            uhid = patient.get('uhid', '')
            if 'AIGG20004839' in uhid or uhid == 'AIGG20004839':
                found = True
                print(f"\n✅ Patient AIGG20004839 FOUND!")
                print(f"   Name: {patient.get('patient_name', 'N/A')}")
                print(f"   Results:")
                for result in patient.get('results', []):
                    print(f"     - {result['parameter']}: {result['value']} [{result['source']}]")
                break
        
        if not found and count > 0:
            print(f"\n   First 5 patients:")
            for i, patient in enumerate(results[:5], 1):
                print(f"   {i}. {patient.get('uhid')} - {len(patient.get('results', []))} tests")
                
    except Exception as e:
        print(f"❌ ERROR: {e}")

if __name__ == "__main__":
    print("=" * 60)
    print("DEBUGGING INDIVIDUAL PARAMETERS")
    print("=" * 60)
    
    # Test HbA1c alone
    test_single_parameter("HbA1c", "11.4")
    
    # Test TSH alone
    test_single_parameter("TSH", "1.4")
    
    print("\n" + "=" * 60)
