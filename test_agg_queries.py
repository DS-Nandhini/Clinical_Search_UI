"""
Test if the aggregation query finds AIGG20004839
"""

import requests
from requests.auth import HTTPBasicAuth
import urllib3
import json
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

ES_URL = "https://172.17.88.216:9200"
USERNAME = "elastic"
PASSWORD = "UCEpPvPbuUrm*SjP2+4U"

# Test HBA1C query
print("Testing HBA1C = 11.4 query:")
print("=" * 60)

hba1c_query = {
    "query": {
        "bool": {
            "must": [
                {
                    "bool": {
                        "should": [
                            {"wildcard": {"parameter_name": "*HBA1C*"}},
                            {"wildcard": {"parameter_name": "*hba1c*"}},
                            {"wildcard": {"parameter_name": "*HbA1c*"}},
                        ],
                        "minimum_should_match": 1
                    }
                },
                {
                    "bool": {
                        "should": [
                            {"range": {"Result": {"gte": 11.3, "lte": 11.5}}}
                        ],
                        "minimum_should_match": 1
                    }
                }
            ]
        }
    },
    "size": 0,
    "aggs": {
        "unique_patients": {
            "terms": {"field": "uhid", "size": 1000}
        }
    }
}

resp = requests.post(
    f"{ES_URL}/his_lab_v2/_search",
    json=hba1c_query,
    auth=HTTPBasicAuth(USERNAME, PASSWORD),
    verify=False
)

if resp.status_code == 200:
    data = resp.json()
    buckets = data.get('aggregations', {}).get('unique_patients', {}).get('buckets', [])
    uhids = [b['key'] for b in buckets]
    
    print(f"Found {len(uhids)} patients with HBA1C ~11.4")
    
    if 'AIGG20004839' in uhids:
        print("✅ AIGG20004839 found in HBA1C results")
    else:
        print("❌ AIGG20004839 NOT in HBA1C results")
        print(f"\nSample UHIDs:")
        for uhid in uhids[:10]:
            print(f"  {uhid}")
else:
    print(f"Error: {resp.status_code}")

print()

# Test TOTAL BILIRUBIN query
print("Testing TOTAL BILIRUBIN = 0.5 query:")
print("=" * 60)

bilirubin_query = {
    "query": {
        "bool": {
            "must": [
                {
                    "bool": {
                        "should": [
                            {"wildcard": {"parameter_name": "*TOTAL BILIRUBIN*"}},
                            {"wildcard": {"parameter_name": "*total bilirubin*"}},
                        ],
                        "minimum_should_match": 1
                    }
                },
                {
                    "bool": {
                        "should": [
                            {"range": {"Result": {"gte": 0.4, "lte": 0.6}}}
                        ],
                        "minimum_should_match": 1
                    }
                }
            ]
        }
    },
    "size": 0,
    "aggs": {
        "unique_patients": {
            "terms": {"field": "uhid", "size": 1000}
        }
    }
}

resp = requests.post(
    f"{ES_URL}/his_lab_v2/_search",
    json=bilirubin_query,
    auth=HTTPBasicAuth(USERNAME, PASSWORD),
    verify=False
)

if resp.status_code == 200:
    data = resp.json()
    buckets = data.get('aggregations', {}).get('unique_patients', {}).get('buckets', [])
    uhids = [b['key'] for b in buckets]
    
    print(f"Found {len(uhids)} patients with TOTAL BILIRUBIN ~0.5")
    
    if 'AIGG20004839' in uhids:
        print("✅ AIGG20004839 found in BILIRUBIN results")
    else:
        print("❌ AIGG20004839 NOT in BILIRUBIN results")
        print(f"\nSample UHIDs:")
        for uhid in uhids[:10]:
            print(f"  {uhid}")
else:
    print(f"Error: {resp.status_code}")
