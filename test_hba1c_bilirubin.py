"""
Test case: HBA1C = 11.4 AND TOTAL BILIRUBIN = 0.5
Expected patient: AIGG20004839
"""

import requests
import json

API_URL = "http://localhost:5003/api/clinical/cohort-search"

def test_and_operator():
    """Test AND operator"""
    
    print("=" * 80)
    print("TEST 1: AND OPERATOR")
    print("=" * 80)
    print("Search: HBA1C = 11.4 AND TOTAL BILIRUBIN = 0.5")
    print("Expected: Patient AIGG20004839 should be found")
    print("-" * 80)
    
    payload = {
        "criteria": [
            {"parameter": "HBA1C", "value": "11.4"},
            {"parameter": "TOTAL BILIRUBIN", "value": "0.5"}
        ],
        "operator": "AND",
        "page": 1,
        "limit": 50
    }
    
    try:
        response = requests.post(API_URL, json=payload, timeout=30)
        
        if response.status_code != 200:
            print(f"❌ ERROR: Status {response.status_code}")
            print(response.text)
            return False
        
        data = response.json()
        total = data.get('cohortCount', 0)
        results = data.get('results', [])
        operator = data.get('operator', 'N/A')
        
        print(f"\n✅ API Response:")
        print(f"   Operator: {operator}")
        print(f"   Total patients: {total}")
        print(f"   Results in page: {len(results)}")
        
        # Check for target patient
        found = False
        for patient in results:
            uhid = patient.get('uhid', '')
            if uhid == 'AIGG20004839':
                found = True
                print(f"\n🎉 SUCCESS: Patient AIGG20004839 FOUND!")
                print(f"   Name: {patient.get('patient_name', 'N/A')}")
                print(f"   Age: {patient.get('age', 'N/A')}")
                print(f"   Gender: {patient.get('gender', 'N/A')}")
                print(f"\n   Matching Lab Results:")
                for result in patient.get('results', []):
                    print(f"     • {result['parameter']}: {result['value']} {result.get('unit', '')} [{result['source']}] on {result.get('date', 'N/A')}")
                break
        
        if not found:
            print(f"\n❌ FAILED: Patient AIGG20004839 NOT FOUND")
            if results:
                print(f"\n   Found these patients instead:")
                for i, patient in enumerate(results[:5], 1):
                    print(f"   {i}. {patient.get('uhid')} - {len(patient.get('results', []))} matching tests")
            return False
        
        return True
        
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

def test_or_operator():
    """Test OR operator"""
    
    print("\n" + "=" * 80)
    print("TEST 2: OR OPERATOR")
    print("=" * 80)
    print("Search: HBA1C = 11.4 OR TOTAL BILIRUBIN = 0.5")
    print("Expected: More patients (anyone with either test)")
    print("-" * 80)
    
    payload = {
        "criteria": [
            {"parameter": "HBA1C", "value": "11.4"},
            {"parameter": "TOTAL BILIRUBIN", "value": "0.5"}
        ],
        "operator": "OR",
        "page": 1,
        "limit": 10
    }
    
    try:
        response = requests.post(API_URL, json=payload, timeout=30)
        
        if response.status_code != 200:
            print(f"❌ ERROR: Status {response.status_code}")
            return False
        
        data = response.json()
        total = data.get('cohortCount', 0)
        results = data.get('results', [])
        operator = data.get('operator', 'N/A')
        
        print(f"\n✅ API Response:")
        print(f"   Operator: {operator}")
        print(f"   Total patients: {total}")
        print(f"   Results in page: {len(results)}")
        
        # Check for target patient
        found = False
        for patient in results:
            if patient.get('uhid') == 'AIGG20004839':
                found = True
                print(f"\n✅ Patient AIGG20004839 found in OR results")
                break
        
        if found:
            print(f"\n🎉 OR operator working correctly!")
        else:
            print(f"\n⚠️ Patient AIGG20004839 not in first page of OR results")
        
        return True
        
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

if __name__ == "__main__":
    print("\n" + "🔬 TESTING PATIENT-LEVEL AND/OR OPERATORS" + "\n")
    
    # Test AND operator (should find AIGG20004839)
    test1_passed = test_and_operator()
    
    # Test OR operator (should find many more patients)
    test2_passed = test_or_operator()
    
    print("\n" + "=" * 80)
    print("FINAL RESULTS:")
    print("=" * 80)
    print(f"Test 1 (AND): {'✅ PASS' if test1_passed else '❌ FAIL'}")
    print(f"Test 2 (OR):  {'✅ PASS' if test2_passed else '❌ FAIL'}")
    print("=" * 80 + "\n")
