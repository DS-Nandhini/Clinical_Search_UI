"""
Test Script for Smart Clinical Search
Tests operator normalization and browse mode functionality
"""

import requests
import json

API_URL = "http://172.17.80.1:5003/api/clinical"

def test_operator_normalization():
    """Test text operator normalization"""
    print("\n" + "="*80)
    print("TEST 1: OPERATOR NORMALIZATION")
    print("="*80)
    
    test_cases = [
        {
            "name": "Symbol operator (>)",
            "criteria": [{"parameter": "HBA1C", "operator": ">", "value": "11"}]
        },
        {
            "name": "Text operator (greater than)",
            "criteria": [{"parameter": "HBA1C", "operator": "greater than", "value": "11"}]
        },
        {
            "name": "Misspelled operator (grater then)",
            "criteria": [{"parameter": "HBA1C", "operator": "grater then", "value": "11"}]
        },
        {
            "name": "Less than text",
            "criteria": [{"parameter": "CREATININE", "operator": "less than", "value": "1.0"}]
        },
        {
            "name": "Equals text",
            "criteria": [{"parameter": "TOTAL BILIRUBIN", "operator": "equals", "value": "0.5"}]
        }
    ]
    
    for test in test_cases:
        print(f"\n{test['name']}:")
        print(f"  Query: {test['criteria']}")
        
        response = requests.post(
            f"{API_URL}/cohort-search",
            json={
                "criteria": test['criteria'],
                "page": 1,
                "limit": 10
            }
        )
        
        if response.ok:
            data = response.json()
            print(f"  ✅ Success: Found {data['cohortCount']} patients")
            if data['results']:
                first_patient = data['results'][0]
                print(f"  Sample: {first_patient['uhid']} - {first_patient['results'][0] if first_patient['results'] else 'No results'}")
        else:
            print(f"  ❌ Error: {response.status_code} - {response.text[:100]}")


def test_browse_mode():
    """Test browse mode (parameter only, no operator/value)"""
    print("\n" + "="*80)
    print("TEST 2: BROWSE MODE (Parameter Only)")
    print("="*80)
    
    test_cases = [
        {
            "name": "Browse TSH (no filter)",
            "criteria": [{"parameter": "TSH", "operator": "", "value": ""}]
        },
        {
            "name": "Browse HBA1C (no filter)",
            "criteria": [{"parameter": "HBA1C", "operator": None, "value": None}]
        },
        {
            "name": "Browse CREATININE",
            "criteria": [{"parameter": "CREATININE"}]  # No operator/value at all
        }
    ]
    
    for test in test_cases:
        print(f"\n{test['name']}:")
        print(f"  Query: {test['criteria']}")
        
        response = requests.post(
            f"{API_URL}/cohort-search",
            json={
                "criteria": test['criteria'],
                "page": 1,
                "limit": 10
            }
        )
        
        if response.ok:
            data = response.json()
            print(f"  ✅ Success: Found {data['cohortCount']} patients (showing all values)")
            if data['results']:
                first_patient = data['results'][0]
                print(f"  Sample: {first_patient['uhid']}")
                if first_patient['results']:
                    result = first_patient['results'][0]
                    print(f"    - {result['parameter']} = {result['value']} {result.get('unit', '')} on {result.get('date', 'N/A')}")
        else:
            print(f"  ❌ Error: {response.status_code} - {response.text[:100]}")


def test_browse_endpoint():
    """Test dedicated browse parameter endpoint"""
    print("\n" + "="*80)
    print("TEST 3: BROWSE PARAMETER ENDPOINT")
    print("="*80)
    
    test_cases = [
        {
            "name": "Browse latest TSH values",
            "parameter": "TSH",
            "limit": 5
        },
        {
            "name": "Browse latest HBA1C values",
            "parameter": "HBA1C",
            "limit": 5
        }
    ]
    
    for test in test_cases:
        print(f"\n{test['name']}:")
        
        response = requests.post(
            f"{API_URL}/browse-parameter",
            json={
                "parameter": test['parameter'],
                "limit": test['limit']
            }
        )
        
        if response.ok:
            data = response.json()
            print(f"  ✅ Success: {data['totalResults']} results (mode: {data.get('mode', 'N/A')})")
            print(f"  Latest values:")
            for i, result in enumerate(data['results'][:5], 1):
                print(f"    {i}. {result['uhid']} - {result['value']} {result['unit']} on {result['date']} ({result['source']})")
        else:
            print(f"  ❌ Error: {response.status_code} - {response.text[:100]}")


def test_range_operators():
    """Test range operators (>, <, >=, <=)"""
    print("\n" + "="*80)
    print("TEST 4: RANGE OPERATORS")
    print("="*80)
    
    test_cases = [
        {
            "name": "HBA1C > 11.4",
            "criteria": [{"parameter": "HBA1C", "operator": ">", "value": "11.4"}]
        },
        {
            "name": "HBA1C >= 11.4",
            "criteria": [{"parameter": "HBA1C", "operator": ">=", "value": "11.4"}]
        },
        {
            "name": "CREATININE < 1.0",
            "criteria": [{"parameter": "CREATININE", "operator": "<", "value": "1.0"}]
        },
        {
            "name": "CREATININE <= 1.0",
            "criteria": [{"parameter": "CREATININE", "operator": "<=", "value": "1.0"}]
        }
    ]
    
    for test in test_cases:
        print(f"\n{test['name']}:")
        
        response = requests.post(
            f"{API_URL}/cohort-search",
            json={
                "criteria": test['criteria'],
                "page": 1,
                "limit": 5
            }
        )
        
        if response.ok:
            data = response.json()
            print(f"  ✅ Found {data['cohortCount']} patients")
            if data['results']:
                for patient in data['results'][:3]:
                    if patient['results']:
                        result = patient['results'][0]
                        print(f"    - {patient['uhid']}: {result['value']} {result.get('unit', '')}")
        else:
            print(f"  ❌ Error: {response.status_code}")


def test_mixed_browse_and_filter():
    """Test combining browse mode with filter mode (OR logic)"""
    print("\n" + "="*80)
    print("TEST 5: MIXED BROWSE AND FILTER (OR)")
    print("="*80)
    
    print("\nBrowse TSH OR Filter HBA1C > 11:")
    
    response = requests.post(
        f"{API_URL}/cohort-search",
        json={
            "criteria": [
                {"parameter": "TSH"},  # Browse mode
                {"parameter": "HBA1C", "operator": ">", "value": "11"}  # Filter mode
            ],
            "operator": "OR",
            "page": 1,
            "limit": 10
        }
    )
    
    if response.ok:
        data = response.json()
        print(f"  ✅ Success: Found {data['cohortCount']} patients")
        print(f"  Operator used: {data.get('operator', 'N/A')}")
        if data['results']:
            print(f"  Sample patients: {[p['uhid'] for p in data['results'][:5]]}")
    else:
        print(f"  ❌ Error: {response.status_code} - {response.text[:100]}")


if __name__ == "__main__":
    print("\n🔬 SMART CLINICAL SEARCH TEST SUITE")
    print("Testing operator normalization, browse mode, and range operators")
    
    try:
        test_operator_normalization()
        test_browse_mode()
        test_browse_endpoint()
        test_range_operators()
        test_mixed_browse_and_filter()
        
        print("\n" + "="*80)
        print("✅ ALL TESTS COMPLETED")
        print("="*80)
        
    except Exception as e:
        print(f"\n❌ Test suite failed: {e}")
        import traceback
        traceback.print_exc()
