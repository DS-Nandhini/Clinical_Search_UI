"""
Test the pagination fix for Clinical Research API
"""
import requests
import json

base_url = "http://localhost:5003/api/clinical"

print("=" * 70)
print("TESTING PAGINATION FIX - Clinical Research API")
print("=" * 70)

# Test 1: First page
print("\n[TEST 1] First Page (page=1, limit=50)")
print("-" * 70)

payload1 = {
    "criteria": [
        {"parameter": "ALBUMIN", "operator": "=", "value": 4.7}
    ],
    "page": 1,
    "limit": 50
}

response1 = requests.post(f"{base_url}/cohort-search", json=payload1, timeout=60)

if response1.status_code == 200:
    data1 = response1.json()
    print(f"✅ Status: {response1.status_code}")
    print(f"📊 Total Cohort: {data1.get('cohortCount')}")
    print(f"📄 Results on Page 1: {len(data1.get('results', []))}")
    print(f"📑 Total Pages: {data1.get('totalPages')}")
    print(f"🔧 Method: {data1.get('method')}")
    print(f"🔑 search_after token: {data1.get('searchAfter')}")
    
    if data1.get('results'):
        print(f"\n✅ Page 1 has {len(data1['results'])} patient records")
        print(f"   First patient: UHID={data1['results'][0].get('uhid')}, "
              f"Results={len(data1['results'][0].get('results', []))}")
    else:
        print("❌ ERROR: Page 1 has NO patient records!")
    
    search_after = data1.get('searchAfter')
    
    # Test 2: Second page using search_after
    if search_after and data1.get('totalPages', 0) > 1:
        print("\n[TEST 2] Second Page (page=2, using search_after)")
        print("-" * 70)
        
        payload2 = {
            "criteria": [
                {"parameter": "ALBUMIN", "operator": "=", "value": 4.7}
            ],
            "page": 2,
            "limit": 50,
            "searchAfter": search_after
        }
        
        response2 = requests.post(f"{base_url}/cohort-search", json=payload2, timeout=60)
        
        if response2.status_code == 200:
            data2 = response2.json()
            print(f"✅ Status: {response2.status_code}")
            print(f"📄 Results on Page 2: {len(data2.get('results', []))}")
            
            if data2.get('results'):
                print(f"✅ Page 2 has {len(data2['results'])} patient records")
                print(f"   First patient: UHID={data2['results'][0].get('uhid')}, "
                      f"Results={len(data2['results'][0].get('results', []))}")
            else:
                print("❌ ERROR: Page 2 has NO patient records (but should have data!)")
        else:
            print(f"❌ Page 2 failed: {response2.status_code}")
    
    # Test 3: Check HIS + APEX merging
    print("\n[TEST 3] Verify HIS + APEX Results Merging")
    print("-" * 70)
    
    sample_results = data1.get('results', [])[:3]
    for patient in sample_results:
        uhid = patient.get('uhid')
        results = patient.get('results', [])
        
        his_count = sum(1 for r in results if r.get('source') == 'HIS')
        apex_count = sum(1 for r in results if r.get('source') == 'APEX')
        
        print(f"\nUHID: {uhid}")
        print(f"  Total Results: {len(results)}")
        print(f"  HIS Results: {his_count}")
        print(f"  APEX Results: {apex_count}")
        
        if his_count > 0 and apex_count > 0:
            print(f"  ✅ Patient has results from BOTH HIS and APEX (merged correctly)")
        elif his_count > 0:
            print(f"  ℹ️  Patient has HIS results only")
        elif apex_count > 0:
            print(f"  ℹ️  Patient has APEX results only")

else:
    print(f"❌ Request failed: {response1.status_code}")
    print(f"Error: {response1.text}")

print("\n" + "=" * 70)
print("TESTING COMPLETE")
print("=" * 70)
