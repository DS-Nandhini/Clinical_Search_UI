"""
Test with size 100000 to see if AIGG20004839 appears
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
                {"bool": {"should": [{"wildcard": {"parameter_name": "*TOTAL BILIRUBIN*"}}], "minimum_should_match": 1}},
                {"bool": {"should": [{"range": {"Result": {"gte": 0.4, "lte": 0.6}}}], "minimum_should_match": 1}}
            ]
        }
    },
    "size": 0,
    "aggs": {
        "unique_patients": {
            "terms": {"field": "uhid", "size": 100000}
        }
    }
}

resp = requests.post(
    f"{ES_URL}/his_lab_v2/_search",
    json=query,
    auth=HTTPBasicAuth(USERNAME, PASSWORD),
    verify=False
)

if resp.status_code == 200:
    data = resp.json()
    buckets = data.get('aggregations', {}).get('unique_patients', {}).get('buckets', [])
    uhids = [b['key'] for b in buckets]
    
    print(f"Total patients with TOTAL BILIRUBIN ~0.5: {len(uhids)}")
    
    if 'AIGG20004839' in uhids:
        idx = uhids.index('AIGG20004839')
        print(f"✅ AIGG20004839 found at position {idx + 1}")
    else:
        print(f"❌ AIGG20004839 NOT FOUND even with size=100000")
        print(f"\nChecking if any AIGG UHIDs exist:")
        aigg_uhids = [u for u in uhids if 'AIGG' in u]
        print(f"  Found {len(aigg_uhids)} AIGG UHIDs")
        if aigg_uhids:
            print(f"  First 10: {aigg_uhids[:10]}")
