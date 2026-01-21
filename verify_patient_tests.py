"""
Search for all tests for patient AIGG20004839 to verify what they have
"""

import requests
import json
from requests.auth import HTTPBasicAuth
import urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

ES_URL = "https://172.17.88.216:9200"
USERNAME = "elastic"
PASSWORD = "UCEpPvPbuUrm*SjP2+4U"

def get_all_tests_for_patient(uhid):
    """Get ALL tests for a specific patient"""
    
    print(f"Retrieving ALL tests for {uhid}")
    print("=" * 60)
    
    query = {
        "query": {"term": {"uhid": uhid}},
        "size": 1000,  # Get all tests
        "_source": ["parameter_name", "Result", "ResultDatetime"]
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
            total = data.get('hits', {}).get('total', {}).get('value', 0)
            
            print(f"Total tests found: {total}")
            print(f"Retrieved: {len(hits)} records")
            print()
            
            # Group by parameter name
            params = {}
            for hit in hits:
                src = hit['_source']
                param = src.get('parameter_name', 'Unknown')
                value = src.get('Result', 'N/A')
                date = src.get('ResultDatetime', '')[:10] if src.get('ResultDatetime') else 'N/A'
                
                if param not in params:
                    params[param] = []
                params[param].append((value, date))
            
            print(f"Unique parameters ({len(params)}):")
            print()
            
            # Look for HbA1c and TSH specifically
            found_hba1c = False
            found_tsh = False
            
            for param, values in sorted(params.items()):
                # Check for HbA1c
                if 'HBA1C' in param.upper() or 'HEMOGLOBIN A1C' in param.upper():
                    found_hba1c = True
                    print(f"✅ {param}:")
                    for val, date in values:
                        print(f"     {val} on {date}")
                        if val == '11.4':
                            print(f"       ⭐ MATCHES search value 11.4")
                
                # Check for TSH
                if 'TSH' in param.upper() or 'THYROID' in param.upper():
                    found_tsh = True
                    print(f"✅ {param}:")
                    for val, date in values:
                        print(f"     {val} on {date}")
                        try:
                            if abs(float(val) - 1.4) <= 0.1:
                                print(f"       ⭐ MATCHES search value 1.4 (±0.1)")
                        except:
                            pass
            
            print()
            print("=" * 60)
            print("SUMMARY:")
            if found_hba1c:
                print("✅ Patient HAS HbA1c test")
            else:
                print("❌ Patient DOES NOT have HbA1c test")
            
            if found_tsh:
                print("✅ Patient HAS TSH test")
            else:
                print("❌ Patient DOES NOT have TSH test")
                print()
                print("This explains why the search fails!")
                print("The user's assumption that this patient has TSH=1.42 is INCORRECT.")
            
            print()
            print("All parameters list:")
            for param in sorted(params.keys()):
                print(f"  - {param}")
                
        else:
            print(f"Error: {resp.status_code}")
            
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    get_all_tests_for_patient("AIGG20004839")
