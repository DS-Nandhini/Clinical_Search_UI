"""
Check exact TOTAL BILIRUBIN value for AIGG20004839
"""

import requests
from requests.auth import HTTPBasicAuth
import urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

ES_URL = "https://172.17.88.216:9200"
USERNAME = "elastic"
PASSWORD = "UCEpPvPbuUrm*SjP2+4U"

query = {
    "query": {
        "bool": {
            "must": [
                {"term": {"uhid": "AIGG20004839"}},
                {"wildcard": {"parameter_name": "*BILIRUBIN*"}}
            ]
        }
    },
    "size": 100,
    "_source": ["parameter_name", "Result", "ResultDatetime"]
}

resp = requests.post(
    f"{ES_URL}/his_lab_v2/_search",
    json=query,
    auth=HTTPBasicAuth(USERNAME, PASSWORD),
    verify=False,
    timeout=10
)

if resp.status_code == 200:
    hits = resp.json().get('hits', {}).get('hits', [])
    print(f"Found {len(hits)} bilirubin tests for AIGG20004839:\n")
    
    for hit in hits:
        src = hit['_source']
        param = src.get('parameter_name')
        value = src.get('Result')
        date = src.get('ResultDatetime', '')[:10]
        print(f"  {param}: {value} on {date}")
        
        if 'TOTAL' in param.upper():
            print(f"    → Searching for TOTAL BILIRUBIN = 0.5")
            print(f"    → Actual value = {value}")
            print(f"    → Match? {value == '0.5' or value == 0.5}")
else:
    print(f"Error: {resp.status_code}")
