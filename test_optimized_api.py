"""
Test script for the optimized Clinical Research API v2
"""
import requests
import time
import json

def test_api():
    base_url = "http://localhost:5003"
    
    print("=" * 60)
    print("Testing Clinical Research API v2 (Optimized)")
    print("=" * 60)
    
    # Test 1: Health check
    print("\n[Test 1] Health Check...")
    try:
        response = requests.get(f"{base_url}/api/clinical/health", timeout=5)
        print(f"✅ Status: {response.status_code}")
        print(f"📊 Response: {json.dumps(response.json(), indent=2)}")
    except Exception as e:
        print(f"❌ Error: {e}")
        return
    
    # Test 2: Small cohort query (C-PEPTIDE = 3.66)
    print("\n[Test 2] Small Cohort Query: C-PEPTIDE = 3.66...")
    try:
        payload = {
            "criteria": [
                {
                    "parameter": "C-PEPTIDE -P.P",
                    "operator": "=",
                    "value": 3.66
                }
            ],
            "page": 1,
            "limit": 20
        }
        
        start_time = time.time()
        response = requests.post(
            f"{base_url}/api/clinical/cohort-search",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=60
        )
        elapsed = time.time() - start_time
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Status: {response.status_code}")
            print(f"⏱️  Response Time: {elapsed:.2f} seconds")
            print(f"👥 Cohort Count: {data.get('cohortCount', 0)}")
            print(f"📄 Results Returned: {len(data.get('results', []))}")
            print(f"🔧 Method: {data.get('method', 'unknown')}")
            print(f"📊 Total Pages: {data.get('totalPages', 0)}")
            
            if data.get('results'):
                print(f"\n📝 Sample Result:")
                sample = data['results'][0]
                print(f"   UHID: {sample.get('uhid')}")
                print(f"   Age: {sample.get('age')}")
                print(f"   Gender: {sample.get('gender')}")
                print(f"   Results: {len(sample.get('results', []))} matching tests")
        else:
            print(f"❌ Status: {response.status_code}")
            print(f"❌ Error: {response.text}")
    except Exception as e:
        print(f"❌ Error: {e}")
    
    # Test 3: Larger cohort query (RDW = 13.7)
    print("\n[Test 3] Large Cohort Query: RDW = 13.7...")
    try:
        payload = {
            "criteria": [
                {
                    "parameter": "RDW",
                    "operator": "=",
                    "value": 13.7
                }
            ],
            "page": 1,
            "limit": 50
        }
        
        start_time = time.time()
        response = requests.post(
            f"{base_url}/api/clinical/cohort-search",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=120
        )
        elapsed = time.time() - start_time
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Status: {response.status_code}")
            print(f"⏱️  Response Time: {elapsed:.2f} seconds")
            print(f"👥 Cohort Count: {data.get('cohortCount', 0)}")
            print(f"📄 Results Returned: {len(data.get('results', []))}")
            print(f"🔧 Method: {data.get('method', 'unknown')}")
            print(f"📊 Total Pages: {data.get('totalPages', 0)}")
        else:
            print(f"❌ Status: {response.status_code}")
            print(f"❌ Error: {response.text}")
    except Exception as e:
        print(f"❌ Error: {e}")
    
    print("\n" + "=" * 60)
    print("Testing Complete!")
    print("=" * 60)

if __name__ == "__main__":
    test_api()
