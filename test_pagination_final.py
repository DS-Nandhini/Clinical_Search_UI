"""
Test PAGINATION FIX - Verify data changes on each page
"""
import requests
import json

API = "http://localhost:5003/api/clinical/cohort-search"

print("="*80)
print("CRITICAL PAGINATION TEST - Data MUST Change on Each Page")
print("="*80)

# Test query
payload = {
    "criteria": [{"parameter": "ALBUMIN", "operator": "=", "value": 4.7}],
    "page": 1,
    "limit": 10
}

# Page 1
print("\n📄 PAGE 1 (no cursor)")
print("-" * 80)
r1 = requests.post(API, json=payload, timeout=60)
data1 = r1.json()

print(f"✅ Status: {r1.status_code}")
print(f"📊 Total Cohort: {data1['cohortCount']}")
print(f"👥 Results on Page 1: {len(data1['results'])}")
print(f"🔑 searchAfter cursor: {data1.get('searchAfter')}")

page1_uhids = [p['uhid'] for p in data1['results']]
print(f"\n📝 Page 1 UHIDs: {page1_uhids[:5]}...")

# Page 2 using cursor
if data1.get('searchAfter'):
    print("\n📄 PAGE 2 (using cursor from page 1)")
    print("-" * 80)
    
    payload2 = {
        "criteria": [{"parameter": "ALBUMIN", "operator": "=", "value": 4.7}],
        "page": 2,
        "limit": 10,
        "searchAfter": data1['searchAfter']
    }
    
    r2 = requests.post(API, json=payload2, timeout=60)
    data2 = r2.json()
    
    print(f"✅ Status: {r2.status_code}")
    print(f"👥 Results on Page 2: {len(data2['results'])}")
    print(f"🔑 searchAfter cursor: {data2.get('searchAfter')}")
    
    page2_uhids = [p['uhid'] for p in data2['results']]
    print(f"\n📝 Page 2 UHIDs: {page2_uhids[:5]}...")
    
    # CRITICAL TEST: Are UHIDs different?
    print("\n" + "="*80)
    print("🔍 VERIFICATION: Are the pages showing DIFFERENT data?")
    print("="*80)
    
    overlap = set(page1_uhids) & set(page2_uhids)
    
    if overlap:
        print(f"❌ FAILED! {len(overlap)} duplicate UHIDs found:")
        print(f"   Duplicates: {list(overlap)[:5]}")
        print(f"\n💥 PAGINATION IS STILL BROKEN - Same data on both pages!")
    else:
        print(f"✅ SUCCESS! Pages show DIFFERENT patients")
        print(f"   Page 1: {page1_uhids[0]} to {page1_uhids[-1]}")
        print(f"   Page 2: {page2_uhids[0]} to {page2_uhids[-1]}")
        print(f"\n🎉 PAGINATION IS WORKING CORRECTLY!")

print("\n" + "="*80)
