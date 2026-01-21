"""
Direct Elasticsearch query to find patient data
"""

import requests
import json
from requests.auth import HTTPBasicAuth
import urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

ES_URL = "https://172.17.88.216:9200"
USERNAME = "elastic"
PASSWORD = "UCEpPvPbuUrm*SjP2+4U"

def search_patient_direct(uhid):
    """Direct ES query for a specific UHID"""
    
    print(f"Searching for UHID: {uhid}")
    print("=" * 60)
    
    # Search in HIS index
    print("\n1. Searching HIS index...")
    query = {
        "query": {"term": {"uhid": uhid}},
        "size": 100,
        "_source": ["uhid", "patient_name", "Age", "Sex", "parameter_name", "Result", "ResultDatetime"]
    }
    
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
            print(f"   Found {len(hits)} records in HIS")
            
            if hits:
                patient_info = hits[0]['_source']
                print(f"\n   Patient Info:")
                print(f"     UHID: {patient_info.get('uhid')}")
                print(f"     Name: {patient_info.get('patient_name')}")
                print(f"     Age: {patient_info.get('Age')}")
                print(f"     Gender: {patient_info.get('Sex')}")
                
                print(f"\n   Lab Results:")
                for hit in hits:
                    src = hit['_source']
                    param = src.get('parameter_name', 'N/A')
                    value = src.get('Result', 'N/A')
                    date = src.get('ResultDatetime', 'N/A')[:10] if src.get('ResultDatetime') else 'N/A'
                    print(f"     {param}: {value} on {date}")
            else:
                print(f"   ❌ No records found in HIS")
        else:
            print(f"   ❌ Error: {resp.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    # Search in APEX index
    print("\n2. Searching APEX index...")
    query = {
        "query": {"term": {"uhid": uhid}},
        "size": 100,
        "_source": ["uhid", "patient_name", "age", "sex", "parameter_name", "result", "result_datetime"]
    }
    
    try:
        resp = requests.post(
            f"{ES_URL}/apex_lab_results_v1/_search",
            json=query,
            auth=HTTPBasicAuth(USERNAME, PASSWORD),
            verify=False,
            timeout=10
        )
        
        if resp.status_code == 200:
            data = resp.json()
            hits = data.get('hits', {}).get('hits', [])
            print(f"   Found {len(hits)} records in APEX")
            
            if hits:
                patient_info = hits[0]['_source']
                print(f"\n   Patient Info:")
                print(f"     UHID: {patient_info.get('uhid')}")
                print(f"     Name: {patient_info.get('patient_name')}")
                print(f"     Age: {patient_info.get('age')}")
                print(f"     Gender: {patient_info.get('sex')}")
                
                print(f"\n   Lab Results:")
                for hit in hits:
                    src = hit['_source']
                    param = src.get('parameter_name', 'N/A')
                    value = src.get('result', 'N/A')
                    date = src.get('result_datetime', 'N/A')[:10] if src.get('result_datetime') else 'N/A'
                    print(f"     {param}: {value} on {date}")
            else:
                print(f"   ❌ No records found in APEX")
        else:
            print(f"   ❌ Error: {resp.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {e}")

if __name__ == "__main__":
    # Try different UHID variations
    uhids_to_try = [
        "AIGG20004839",    # Standard format
        "AIGG2000483 9",   # With typo from screenshot
        "20004839",        # Without prefix
    ]
    
    for uhid in uhids_to_try:
        search_patient_direct(uhid)
        print("\n" + "=" * 60 + "\n")
