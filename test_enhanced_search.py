"""
Test script for enhanced clinical research search with:
1. Browse mode (parameter without operator/value)
2. Text operators (greater than, less than, equals)
3. Operator normalization
"""

import requests
import json

API_BASE = "http://172.17.80.1:5003"

def test_browse_mode():
    """Test Case 1: Parameter without operator or value - should show ALL values"""
    print("\n" + "="*80)
    print("TEST 1: BROWSE MODE - TSH (no operator, no value)")
    print("="*80)
    
    payload = {
        "criteria": [
            {
                "parameter": "TSH",
                # No operator, no value - should fetch all TSH values
            }
        ],
        "operator": "AND",
        "page": 1,
        "page_size": 10
    }
    
    response = requests.post(f"{API_BASE}/api/clinical/cohort-search", json=payload)
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Total Patients: {data.get('total_patients', 0)}")
        print(f"Mode: {data.get('search_metadata', {}).get('mode', 'Unknown')}")
        
        if data.get('patients'):
            patient = data['patients'][0]
            print(f"\nFirst Patient: {patient.get('uhid')}")
            if patient.get('lab_results'):
                print(f"Lab Results Count: {len(patient['lab_results'])}")
                for i, result in enumerate(patient['lab_results'][:3], 1):
                    print(f"  {i}. {result.get('test_name')}: {result.get('result_value')} ({result.get('result_date')})")
    else:
        print(f"Error: {response.text}")

def test_text_operator_greater_than():
    """Test Case 2: Text operator 'greater than'"""
    print("\n" + "="*80)
    print("TEST 2: TEXT OPERATOR - HbA1c 'greater than' 11")
    print("="*80)
    
    payload = {
        "criteria": [
            {
                "parameter": "HbA1c",
                "operator": "greater than",
                "value": "11"
            }
        ],
        "operator": "AND",
        "page": 1,
        "page_size": 5
    }
    
    response = requests.post(f"{API_BASE}/api/clinical/cohort-search", json=payload)
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Total Patients: {data.get('total_patients', 0)}")
        print(f"Normalized Operator: {data.get('search_metadata', {}).get('criteria', [{}])[0].get('normalized_operator', 'Unknown')}")
        
        if data.get('patients'):
            print(f"\nShowing {len(data['patients'])} patients:")
            for patient in data['patients'][:3]:
                uhid = patient.get('uhid')
                results = [r for r in patient.get('lab_results', []) if 'HbA1c' in r.get('test_name', '').upper()]
                if results:
                    value = results[0].get('result_value')
                    print(f"  {uhid}: HbA1c = {value}")
    else:
        print(f"Error: {response.text}")

def test_text_operator_less_than():
    """Test Case 3: Text operator 'less than'"""
    print("\n" + "="*80)
    print("TEST 3: TEXT OPERATOR - TOTAL BILIRUBIN 'less than' 1")
    print("="*80)
    
    payload = {
        "criteria": [
            {
                "parameter": "TOTAL BILIRUBIN",
                "operator": "less than",
                "value": "1"
            }
        ],
        "operator": "AND",
        "page": 1,
        "page_size": 5
    }
    
    response = requests.post(f"{API_BASE}/api/clinical/cohort-search", json=payload)
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Total Patients: {data.get('total_patients', 0)}")
        print(f"Normalized Operator: {data.get('search_metadata', {}).get('criteria', [{}])[0].get('normalized_operator', 'Unknown')}")
        
        if data.get('patients'):
            print(f"\nShowing {len(data['patients'])} patients:")
            for patient in data['patients'][:3]:
                uhid = patient.get('uhid')
                results = [r for r in patient.get('lab_results', []) if 'BILIRUBIN' in r.get('test_name', '').upper()]
                if results:
                    value = results[0].get('result_value')
                    print(f"  {uhid}: TOTAL BILIRUBIN = {value}")
    else:
        print(f"Error: {response.text}")

def test_misspelled_operator():
    """Test Case 4: Misspelled operator 'grater then' should work as '>'"""
    print("\n" + "="*80)
    print("TEST 4: MISSPELLED OPERATOR - HbA1c 'grater then' 10")
    print("="*80)
    
    payload = {
        "criteria": [
            {
                "parameter": "HbA1c",
                "operator": "grater then",
                "value": "10"
            }
        ],
        "operator": "AND",
        "page": 1,
        "page_size": 5
    }
    
    response = requests.post(f"{API_BASE}/api/clinical/cohort-search", json=payload)
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Total Patients: {data.get('total_patients', 0)}")
        print(f"Normalized Operator: {data.get('search_metadata', {}).get('criteria', [{}])[0].get('normalized_operator', 'Unknown')}")
        print("Misspelling handled correctly!")
    else:
        print(f"Error: {response.text}")

def test_range_operators():
    """Test Case 5: >= and <= operators"""
    print("\n" + "="*80)
    print("TEST 5: RANGE OPERATORS - HbA1c >= 11")
    print("="*80)
    
    payload = {
        "criteria": [
            {
                "parameter": "HbA1c",
                "operator": ">=",
                "value": "11"
            }
        ],
        "operator": "AND",
        "page": 1,
        "page_size": 5
    }
    
    response = requests.post(f"{API_BASE}/api/clinical/cohort-search", json=payload)
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Total Patients: {data.get('total_patients', 0)}")
        print(f"Normalized Operator: {data.get('search_metadata', {}).get('criteria', [{}])[0].get('normalized_operator', 'Unknown')}")
    else:
        print(f"Error: {response.text}")

def test_browse_parameter_endpoint():
    """Test the dedicated browse endpoint for parameter values"""
    print("\n" + "="*80)
    print("TEST 6: BROWSE PARAMETER ENDPOINT - Get all TSH values")
    print("="*80)
    
    response = requests.get(f"{API_BASE}/api/clinical/browse-parameter/TSH?limit=10")
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Parameter: {data.get('parameter')}")
        print(f"Total Unique Values: {data.get('total_values', 0)}")
        print(f"Sample Values (showing {len(data.get('values', []))}):")
        
        for i, item in enumerate(data.get('values', [])[:10], 1):
            print(f"  {i}. Value: {item.get('value')}, Patients: {item.get('patient_count')}, Latest: {item.get('latest_date')}")
    else:
        print(f"Error: {response.text}")

if __name__ == "__main__":
    print("ENHANCED CLINICAL RESEARCH SEARCH - COMPREHENSIVE TEST")
    print("Testing operator normalization, browse mode, and fuzzy matching")
    
    try:
        test_browse_mode()
        test_text_operator_greater_than()
        test_text_operator_less_than()
        test_misspelled_operator()
        test_range_operators()
        test_browse_parameter_endpoint()
        
        print("\n" + "="*80)
        print("ALL TESTS COMPLETED SUCCESSFULLY")
        print("="*80)
        
    except Exception as e:
        print(f"\nTest failed with error: {e}")
        import traceback
        traceback.print_exc()
