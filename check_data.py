from backend.es_client import ElasticsearchClient
import json

es = ElasticsearchClient('https://172.17.88.216:9200', 'elastic', 'UCEpPvPbuUrm*SjP2+4U', verify_certs=False)

# Check unique item_names for this patient
query = {
    'query': {'term': {'uhid': 'AIGG20076813'}},
    'size': 0,
    'aggs': {
        'unique_items': {
            'terms': {'field': 'item_name', 'size': 100}
        }
    }
}
response = es.search('his_lab_v2', query)
buckets = response.get('aggregations', {}).get('unique_items', {}).get('buckets', [])
print('=== All unique item_names for this patient (HIS) ===')
for b in buckets[:30]:
    print(f"{b['key']}: {b['doc_count']} records")

# Check for TOTAL WBC as item_name
query2 = {
    'query': {
        'bool': {
            'must': [
                {'term': {'uhid': 'AIGG20076813'}},
                {'term': {'item_name': 'TOTAL WBC'}}
            ]
        }
    },
    'size': 3
}
response2 = es.search('his_lab_v2', query2)
hits = response2.get('hits', {}).get('hits', [])
print(f'\n=== TOTAL WBC as item_name: {len(hits)} records ===')
if hits:
    for hit in hits[:1]:
        print(json.dumps(hit['_source'], indent=2, default=str))
