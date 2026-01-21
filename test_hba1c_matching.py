"""
Test if HBA1C parameter matching works
"""

import requests
import json
from requests.auth import HTTPBasicAuth
import urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

ES_URL = "https://172.17.88.216:9200"
USERNAME = "elastic"
PASSWORD = "UCEpPvPbuUrm*SjP2+4U"

def test_hba1c_search():
    """Test searching for HBA1C parameter"""
    
    print("Testing HBA1C search in Elasticsearch")
    print("=" * 60)
    
    # Test 1: Wildcard search for HbA1c
    query = {
        "query": {
            "bool": {
                "must": [
                    {"wildcard": {"parameter_name": "*HbA1c*"}},
                    {"range": {"Result": {"gte": 11.3, "lte": 11.5}}}
                ]
            }
        },
        "size": 10,
        "_source": ["uhid", "patient_name", "parameter_name", "Result"]
    }
    
    print("\n1. Wildcard search: *HbA1c*")
    try:
        resp = requests.post(
            f"{ES_URL}/his_lab_v2/_search",
            json=query,
            auth=HTTPBasicAuth(USERNAME, PASSWORD),
            verify=False,
            timeout=10
        )
        
        if resp.status_code == 200:
            data = resp.json()
            hits = data.get('hits', {}).get('hits', [])
            total = data.get('hits', {}).get('total', {}).get('value', 0)
            print(f"   Total matches: {total}")
            
            if hits:
                print(f"   First {len(hits)} results:")
                for hit in hits:
                    src = hit['_source']
                    print(f"     {src.get('uhid')}: {src.get('parameter_name')} = {src.get('Result')}")
        else:
            print(f"   Error: {resp.status_code}")
    except Exception as e:
        print(f"   Error: {e}")
    
    # Test 2: Case-insensitive match for "hba1c"
    query2 = {
        "query": {
            "bool": {
                "must": [
                    {"wildcard": {"parameter_name": "*hba1c*"}},
                    {"range": {"Result": {"gte": 11.3, "lte": 11.5}}}
                ]
            }
        },
        "size": 10,
        "_source": ["uhid", "patient_name", "parameter_name", "Result"]
    }
    
    print("\n2. Wildcard search (lowercase): *hba1c*")
    try:
        resp = requests.post(
            f"{ES_URL}/his_lab_v2/_search",
            json=query2,
            auth=HTTPBasicAuth(USERNAME, PASSWORD),
            verify=False,
            timeout=10
        )
        
        if resp.status_code == 200:
            data = resp.json()
            hits = data.get('hits', {}).get('hits', [])
            total = data.get('hits', {}).get('total', {}).get('value', 0)
            print(f"   Total matches: {total}")
            
            if hits:
                print(f"   First {len(hits)} results:")
                for hit in hits:
                    src = hit['_source']
                    print(f"     {src.get('uhid')}: {src.get('parameter_name')} = {src.get('Result')}")
        else:
            print(f"   Error: {resp.status_code}")
    except Exception as e:
        print(f"   Error: {e}")
    
    # Test 3: Match exact "HBA1C :"
    query3 = {
        "query": {
            "bool": {
                "must": [
                    {"wildcard": {"parameter_name": "*HBA1C*"}},
                    {"range": {"Result": {"gte": 11.3, "lte": 11.5}}}
                ]
            }
        },
        "size": 10,
        "_source": ["uhid", "patient_name", "parameter_name", "Result"]
    }
    
    print("\n3. Wildcard search (uppercase): *HBA1C*")
    try:
        resp = requests.post(
            f"{ES_URL}/his_lab_v2/_search",
            json=query3,
            auth=HTTPBasicAuth(USERNAME, PASSWORD),
            verify=False,
            timeout=10
        )
        
        if resp.status_code == 200:
            data = resp.json()
            hits = data.get('hits', {}).get('hits', [])
            total = data.get('hits', {}).get('total', {}).get('value', 0)
            print(f"   Total matches: {total}")
            
            if hits:
                print(f"   First {len(hits)} results:")
                found_target = False
                for hit in hits:
                    src = hit['_source']
                    uhid = src.get('uhid')
                    param = src.get('parameter_name')
                    value = src.get('Result')
                    print(f"     {uhid}: {param} = {value}")
                    
                    if uhid == 'AIGG20004839':
                        found_target = True
                        print(f"       ✅ FOUND TARGET PATIENT!")
                
                if not found_target and total > 10:
                    print(f"\n   Target patient may be in remaining {total - len(hits)} results...")
        else:
            print(f"   Error: {resp.status_code}")
    except Exception as e:
        print(f"   Error: {e}")

if __name__ == "__main__":
    test_hba1c_search()
