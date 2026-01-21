"""
Test script to verify PATIENT-LEVEL intersection logic
Tests the specific bug case: AIGG20004839 with HbA1c=11.4 AND TSH=1.4
"""

import requests
import json

API_URL = "http://localhost:5003/api/clinical/cohort-search"

def test_patient_level_intersection():
    """
    Test Case: Patient AIGG20004839
    - HbA1c = 11.4 (stored in one document)
    - TSH = 1.42 (stored in another document)
    
    Search Query: HbA1c = 11.4 AND TSH = 1.4
    
    Expected: Patient SHOULD BE RETURNED (patient-level matching)
    Old Bug: Patient was NOT returned (document-level matching)
    """
    
    print("=" * 80)
    print("TESTING PATIENT-LEVEL INTERSECTION LOGIC")
    print("=" * 80)
    print()
    print("Patient: AIGG20004839")
    print("  - HbA1c = 11.4")
    print("  - TSH = 1.42")
    print()
    print("Search Query: HbA1c = 11.4 AND TSH = 1.4")
    print("=" * 80)
    print()
    
    # Build search request
    search_payload = {
        "criteria": [
            {"parameter": "HbA1c", "value": "11.4"},
            {"parameter": "TSH", "value": "1.4"}
        ],
        "page": 1,
        "limit": 50
    }
    
    print("Sending search request...")
    print(json.dumps(search_payload, indent=2))
    print()
    
    try:
        response = requests.post(API_URL, json=search_payload, timeout=30)
        
        if response.status_code != 200:
            print(f"❌ ERROR: API returned status {response.status_code}")
            print(response.text)
            return False
        
        data = response.json()
        
        print(f"✅ API Response received")
        print(f"   Total cohort count: {data.get('cohortCount', 0)}")
        print(f"   Results in page: {len(data.get('results', []))}")
        print(f"   Method: {data.get('method', 'N/A')}")
        print()
        
        # Check if patient AIGG20004839 is in results
        results = data.get('results', [])
        target_patient = None
        
        for patient in results:
            uhid = patient.get('uhid', '')
            if 'AIGG20004839' in uhid or uhid == 'AIGG20004839':
                target_patient = patient
                break
        
        print("=" * 80)
        if target_patient:
            print("✅ SUCCESS: Patient AIGG20004839 FOUND in results!")
            print("=" * 80)
            print()
            print(f"Patient Details:")
            print(f"  UHID: {target_patient.get('uhid')}")
            print(f"  Name: {target_patient.get('patient_name', 'N/A')}")
            print(f"  Age: {target_patient.get('age', 'N/A')}")
            print(f"  Gender: {target_patient.get('gender', 'N/A')}")
            print()
            print(f"  Lab Results ({len(target_patient.get('results', []))} tests):")
            for result in target_patient.get('results', []):
                print(f"    - {result['parameter']}: {result['value']} {result.get('unit', '')} "
                      f"[{result['source']}] on {result.get('date', 'N/A')}")
            print()
            print("🎉 PATIENT-LEVEL INTERSECTION WORKING CORRECTLY!")
            return True
        else:
            print("❌ FAILED: Patient AIGG20004839 NOT FOUND in results!")
            print("=" * 80)
            print()
            print("This indicates the bug is NOT fixed.")
            print("The patient should be returned because:")
            print("  1. Patient has HbA1c = 11.4 in their records")
            print("  2. Patient has TSH = 1.42 (within ±0.1 of 1.4)")
            print("  3. Parameters should be matched at PATIENT level, not document level")
            print()
            print("Returned UHIDs:")
            for i, patient in enumerate(results[:10], 1):
                print(f"  {i}. {patient.get('uhid')} - {len(patient.get('results', []))} matching tests")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ REQUEST ERROR: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = test_patient_level_intersection()
    
    print()
    print("=" * 80)
    if success:
        print("TEST RESULT: ✅ PASS - Patient-level intersection working correctly")
    else:
        print("TEST RESULT: ❌ FAIL - Patient-level intersection NOT working")
    print("=" * 80)
