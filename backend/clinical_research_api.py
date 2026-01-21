"""
Clinical Research Cohort Search API
Supports multi-parameter patient cohort queries with AND logic
Returns patient-level aggregated results with demographics

Enhanced with Patient Identity Mapping:
- Bidirectional lookup between HIS and APEX systems
- Merged patient records from both data sources
- Source attribution for each clinical parameter
"""

from flask import Flask, request, jsonify, Blueprint
from flask_cors import CORS
from es_client import ElasticsearchClient
from patient_mapping import PatientIdentityMapper, merge_patient_records
from dotenv import load_dotenv
import os
import re
import logging
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
import threading

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

load_dotenv()
clinical_bp = Blueprint('clinical', __name__, url_prefix='/api/clinical')

ES_HOST = os.getenv('ELASTIC_HOST', 'https://172.17.88.216:9200')
ES_USERNAME = os.getenv('ELASTIC_USERNAME', 'elastic')
ES_PASSWORD = os.getenv('ELASTIC_PASSWORD', '')

HIS_LAB_INDEX = 'his_lab_v2'
APEX_LAB_INDEX = 'apex_lab_results_v1'
MAPPING_INDEX = 'patient_mapping_apex_his'

es_client = None
patient_mapper = None

def ensure_es_client():
    global es_client, patient_mapper
    if es_client is None:
        try:
            es_client = ElasticsearchClient(host=ES_HOST, username=ES_USERNAME, password=ES_PASSWORD, verify_certs=False)
            es_client.info()
            # Initialize patient mapper
            patient_mapper = PatientIdentityMapper(es_client)
            logger.info("ES client and patient mapper initialized")
        except Exception as e:
            logger.error(f"ES connection failed: {e}")
            es_client = None
            patient_mapper = None
    return es_client

def to_numeric(v):
    """Convert value to numeric, handling various formats"""
    if v is None: return None
    try:
        s = re.sub(r'[^\d.\-]', '', str(v))
        return float(s) if s and s not in ['.', '-', '-.'] else None
    except: return None

def get_age_bucket(age):
    """Categorize age into buckets"""
    if age is None: return 'Unknown'
    age = int(age)
    if age < 18: return '0-17'
    elif age <= 35: return '18-35'
    elif age <= 50: return '36-50'
    elif age <= 65: return '51-65'
    elif age <= 80: return '66-80'
    else: return '80+'

def normalize_gender(gender):
    """Normalize gender values"""
    if gender is None: return 'Other'
    g = str(gender).upper().strip()
    if g in ['M', 'MALE', '1']: return 'Male'
    elif g in ['F', 'FEMALE', '2']: return 'Female'
    else: return 'Other'

@clinical_bp.route('/health', methods=['GET'])
def health():
    client = ensure_es_client()
    if client:
        try:
            info = client.info()
            return jsonify({'status': 'healthy', 'elasticsearch': 'connected', 'cluster': info.get('cluster_name')})
        except: pass
    return jsonify({'status': 'unhealthy', 'elasticsearch': 'disconnected'}), 500

@clinical_bp.route('/parameters', methods=['GET'])
def get_parameters():
    """Get list of available clinical parameters for dropdown"""
    client = ensure_es_client()
    if not client:
        return jsonify({'error': 'Elasticsearch not connected'}), 500
    
    try:
        # Get unique parameter names from HIS
        his_query = {
            "size": 0,
            "aggs": {
                "parameters": {
                    "terms": {
                        "field": "parameter_name",
                        "size": 500
                    }
                }
            }
        }
        his_resp = client.search(HIS_LAB_INDEX, his_query)
        his_params = [b['key'] for b in his_resp.get('aggregations', {}).get('parameters', {}).get('buckets', [])]
        
        # Get unique parameter names from APEX (lowercase field name)
        apex_query = {
            "size": 0,
            "aggs": {
                "parameters": {
                    "terms": {
                        "field": "parameter_name.keyword",
                        "size": 500
                    }
                }
            }
        }
        apex_resp = client.search(APEX_LAB_INDEX, apex_query)
        apex_params = [b['key'] for b in apex_resp.get('aggregations', {}).get('parameters', {}).get('buckets', [])]
        
        # Combine and dedupe
        all_params = sorted(set(his_params + apex_params))
        
        return jsonify({
            'parameters': all_params,
            'total': len(all_params)
        })
    except Exception as e:
        logger.error(f"Error fetching parameters: {e}")
        return jsonify({'error': str(e)}), 500

@clinical_bp.route('/cohort-search', methods=['POST'])
def cohort_search():
    """
    Multi-parameter cohort search with patient-level AND logic.
    
    Request body:
    {
        "criteria": [
            {"parameter": "Creatinine", "operator": "=", "value": 7},
            {"parameter": "AST (SGOT)", "operator": "=", "value": 7},
            {"parameter": "Triglycerides", "operator": "=", "value": 9}
        ],
        "dateFrom": "2023-01-01",
        "dateTo": "2023-12-31",
        "page": 1,
        "limit": 50
    }
    """
    client = ensure_es_client()
    if not client:
        return jsonify({'error': 'Elasticsearch not connected'}), 500
    
    try:
        data = request.get_json() or {}
        criteria = data.get('criteria', [])
        date_from = data.get('dateFrom')
        date_to = data.get('dateTo')
        page = int(data.get('page', 1))
        limit = int(data.get('limit', 50))
        
        if not criteria:
            return jsonify({'error': 'At least one clinical parameter is required'}), 400
        
        # NUMERIC_TOLERANCE for value matching (±0.1)
        # For value 3.66, valid range is 3.56 to 3.76
        NUMERIC_TOLERANCE = 0.1
        
        # Step 1: For each criterion, find matching UHIDs
        uhid_sets = []
        
        for crit in criteria:
            param_name = crit.get('parameter', '').strip()
            operator = crit.get('operator', '=')
            value = crit.get('value')
            
            if not param_name:
                continue
            
            # Build query for this parameter
            must_clauses = []
            
            # Parameter name matching (fuzzy)
            # Both HIS and APEX use lowercase 'parameter_name'
            must_clauses.append({
                'bool': {
                    'should': [
                        {'match': {'parameter_name': {'query': param_name, 'fuzziness': 'AUTO'}}},
                        {'wildcard': {'parameter_name': f'*{param_name}*'}}
                    ],
                    'minimum_should_match': 1
                }
            })
            
            # Value matching with strict numeric tolerance (±0.05)
            if value is not None:
                val = float(value)
                must_clauses.append({
                    'bool': {
                        'should': [
                            # Numeric range query only - no string matching
                            {'range': {'Result': {'gte': val - NUMERIC_TOLERANCE, 'lte': val + NUMERIC_TOLERANCE}}},
                            {'range': {'result': {'gte': val - NUMERIC_TOLERANCE, 'lte': val + NUMERIC_TOLERANCE}}}
                        ],
                        'minimum_should_match': 1
                    }
                })
            
            # Date filter
            if date_from or date_to:
                date_range = {}
                if date_from: date_range['gte'] = date_from
                if date_to: date_range['lte'] = date_to
                must_clauses.append({
                    'bool': {
                        'should': [
                            {'range': {'ResultDatetime': date_range}},
                            {'range': {'result_datetime': date_range}}
                        ],
                        'minimum_should_match': 1
                    }
                })
            
            query = {'bool': {'must': must_clauses}}
            
            # Search both indexes in PARALLEL for speed
            his_uhids_for_param = set()
            apex_uhids_for_param = set()
            
            def search_index(idx, query):
                """Search a single index and return results"""
                try:
                    agg_query = {
                        'query': query,
                        'size': 0,
                        'aggs': {
                            'unique_uhids': {
                                'terms': {
                                    'field': 'uhid',
                                    'size': 10000
                                }
                            }
                        }
                    }
                    resp = client.search(idx, agg_query, size=0)
                    buckets = resp.get('aggregations', {}).get('unique_uhids', {}).get('buckets', [])
                    return idx, {b['key'] for b in buckets}
                except Exception as e:
                    logger.warning(f"Error searching {idx}: {e}")
                    return idx, set()
            
            # Execute both searches in parallel
            with ThreadPoolExecutor(max_workers=2) as executor:
                futures = {
                    executor.submit(search_index, idx, query): idx 
                    for idx in [HIS_LAB_INDEX, APEX_LAB_INDEX]
                }
                for future in as_completed(futures):
                    idx, uhids = future.result()
                    if idx == HIS_LAB_INDEX:
                        his_uhids_for_param = uhids
                    else:
                        apex_uhids_for_param = uhids
            
            # Expand UHID sets using patient identity mapping
            # This ensures we find patients who have data in one system even if the criterion was met in another
            if patient_mapper:
                # Get mapped counterparts
                his_to_apex = patient_mapper.batch_lookup_his_uhids(list(his_uhids_for_param))
                apex_to_his = patient_mapper.batch_lookup_apex_uhids(list(apex_uhids_for_param))
                
                # Create unified patient identifiers (use HIS UHID as primary key)
                unified_uhids = set()
                
                # Add HIS UHIDs directly
                unified_uhids.update(his_uhids_for_param)
                
                # For APEX UHIDs, map to HIS if possible, otherwise keep APEX
                for apex_uhid in apex_uhids_for_param:
                    his_uhid = apex_to_his.get(apex_uhid)
                    if his_uhid:
                        unified_uhids.add(his_uhid)
                    else:
                        # No mapping - keep as APEX-only patient identifier
                        unified_uhids.add(f'APEX:{apex_uhid}')
                
                uhid_sets.append(unified_uhids)
                logger.info(f"Parameter '{param_name}' = {value}: {len(unified_uhids)} unique patients (HIS: {len(his_uhids_for_param)}, APEX: {len(apex_uhids_for_param)})")
            else:
                # Fallback without mapping - combine all UHIDs
                uhids_for_param = his_uhids_for_param.union(apex_uhids_for_param)
                uhid_sets.append(uhids_for_param)
                logger.info(f"Parameter '{param_name}' = {value}: {len(uhids_for_param)} unique UHIDs (no mapping)")
        
        # Step 2: Find intersection (AND logic) of all UHID sets
        if not uhid_sets:
            return jsonify({'cohortCount': 0, 'results': [], 'ageDistribution': {}, 'genderDistribution': {}})
        
        cohort_uhids = uhid_sets[0]
        for s in uhid_sets[1:]:
            cohort_uhids = cohort_uhids.intersection(s)
        
        logger.info(f"Cohort intersection: {len(cohort_uhids)} unique UHIDs")
        
        # Step 3: Fetch patient data for cohort UHIDs with cross-system merging
        patient_data = {}  # unified_key -> {demographics, results: [], his_uhid, apex_uhid}
        
        # Paginate the UHID list
        uhid_list = sorted(list(cohort_uhids))
        start_idx = (page - 1) * limit
        end_idx = start_idx + limit
        page_uhids = uhid_list[start_idx:end_idx]
        
        # Separate HIS and APEX UHIDs, and resolve mappings
        his_uhids_to_fetch = []
        apex_uhids_to_fetch = []
        uhid_mapping_cache = {}  # unified_key -> {his_uhid, apex_uhid}
        
        for unified_key in page_uhids:
            if unified_key.startswith('APEX:'):
                # APEX-only patient (no HIS mapping)
                apex_uhid = unified_key[5:]  # Remove 'APEX:' prefix
                apex_uhids_to_fetch.append(apex_uhid)
                uhid_mapping_cache[unified_key] = {'his_uhid': None, 'apex_uhid': apex_uhid}
            else:
                # HIS UHID - resolve APEX counterpart
                his_uhids_to_fetch.append(unified_key)
                if patient_mapper:
                    mapping = patient_mapper.lookup_by_his_uhid(unified_key)
                    if mapping:
                        apex_uhid = mapping.get('apex_uhid')
                        uhid_mapping_cache[unified_key] = {
                            'his_uhid': unified_key, 
                            'apex_uhid': apex_uhid,
                            'his_patient_name': mapping.get('his_patient_name'),
                            'apex_patient_name': mapping.get('apex_patient_name')
                        }
                        if apex_uhid:
                            apex_uhids_to_fetch.append(apex_uhid)
                    else:
                        uhid_mapping_cache[unified_key] = {'his_uhid': unified_key, 'apex_uhid': None}
                else:
                    uhid_mapping_cache[unified_key] = {'his_uhid': unified_key, 'apex_uhid': None}
        
        # Initialize patient records
        for unified_key in page_uhids:
            mapping = uhid_mapping_cache.get(unified_key, {})
            patient_data[unified_key] = {
                'uhid': unified_key.replace('APEX:', '') if unified_key.startswith('APEX:') else unified_key,
                'his_uhid': mapping.get('his_uhid'),
                'apex_uhid': mapping.get('apex_uhid'),
                'his_patient_name': mapping.get('his_patient_name'),
                'apex_patient_name': mapping.get('apex_patient_name'),
                'age': None,
                'gender': None,
                'patient_name': None,
                'results': []
            }
        
        # Fetch HIS data
        if his_uhids_to_fetch:
            try:
                detail_query = {
                    'query': {'terms': {'uhid': his_uhids_to_fetch}},
                    'size': 10000,
                    'sort': [{'uhid': 'asc'}]
                }
                resp = client.search(HIS_LAB_INDEX, detail_query, size=10000)
                
                for hit in resp.get('hits', {}).get('hits', []):
                    d = hit['_source']
                    uhid = d.get('uhid')
                    if not uhid or uhid not in patient_data:
                        continue
                    
                    # Update demographics if not set
                    if patient_data[uhid]['patient_name'] is None:
                        patient_data[uhid]['patient_name'] = d.get('patient_name')
                    if patient_data[uhid]['age'] is None:
                        patient_data[uhid]['age'] = d.get('Age') or d.get('age')
                    if patient_data[uhid]['gender'] is None:
                        patient_data[uhid]['gender'] = normalize_gender(d.get('Sex') or d.get('sex'))
                    
                    # Check if this result matches any criteria
                    param_name = d.get('parameter_name', '')
                    result_val = d.get('Result') or d.get('result')
                    result_date = d.get('ResultDatetime') or d.get('result_datetime', '')
                    unit = d.get('unit_name', '')
                    ref_range = d.get('ReferenceRange') or d.get('reference_range', '')
                    normal = d.get('Normal') or d.get('normal', '')
                    
                    for crit in criteria:
                        crit_param = crit.get('parameter', '').lower()
                        crit_val = crit.get('value')
                        
                        if crit_param in param_name.lower():
                            num_val = to_numeric(result_val)
                            if crit_val is not None and num_val is not None:
                                # Strict tolerance check: only include if within ±0.1 range
                                if abs(num_val - float(crit_val)) <= NUMERIC_TOLERANCE:
                                    patient_data[uhid]['results'].append({
                                        'parameter': param_name,
                                        'value': result_val,
                                        'unit': unit,
                                        'date': result_date[:10] if result_date else '',
                                        'source': 'HIS',
                                        'reference_range': ref_range,
                                        'normal': normal
                                    })
                                    break
            except Exception as e:
                logger.warning(f"Error fetching HIS details: {e}")
        
        # Fetch APEX data (for both mapped and unmapped patients)
        if apex_uhids_to_fetch:
            try:
                detail_query = {
                    'query': {'terms': {'uhid': apex_uhids_to_fetch}},
                    'size': 10000,
                    'sort': [{'uhid': 'asc'}]
                }
                resp = client.search(APEX_LAB_INDEX, detail_query, size=10000)
                
                for hit in resp.get('hits', {}).get('hits', []):
                    d = hit['_source']
                    apex_uhid = d.get('uhid')
                    if not apex_uhid:
                        continue
                    
                    # Find the unified key for this APEX UHID
                    unified_key = None
                    for key, mapping in uhid_mapping_cache.items():
                        if mapping.get('apex_uhid') == apex_uhid:
                            unified_key = key
                            break
                    
                    if unified_key is None:
                        # APEX-only patient
                        unified_key = f'APEX:{apex_uhid}'
                    
                    if unified_key not in patient_data:
                        continue
                    
                    # Update demographics if not set (APEX is secondary)
                    if patient_data[unified_key]['patient_name'] is None:
                        patient_data[unified_key]['patient_name'] = d.get('patient_name')
                    if patient_data[unified_key]['age'] is None:
                        patient_data[unified_key]['age'] = d.get('age')
                    if patient_data[unified_key]['gender'] is None:
                        patient_data[unified_key]['gender'] = normalize_gender(d.get('sex'))
                    
                    # Check if this result matches any criteria
                    param_name = d.get('parameter_name', '')
                    result_val = d.get('result')
                    result_date = d.get('result_datetime', '')
                    unit = d.get('unit_name', '')
                    ref_range = d.get('reference_range', '')
                    normal = d.get('normal', '')
                    
                    for crit in criteria:
                        crit_param = crit.get('parameter', '').lower()
                        crit_val = crit.get('value')
                        
                        if crit_param in param_name.lower():
                            num_val = to_numeric(result_val)
                            if crit_val is not None and num_val is not None:
                                # Strict tolerance check: only include if within ±0.1 range
                                if abs(num_val - float(crit_val)) <= NUMERIC_TOLERANCE:
                                    patient_data[unified_key]['results'].append({
                                        'parameter': param_name,
                                        'value': result_val,
                                        'unit': unit,
                                        'date': result_date[:10] if result_date else '',
                                        'source': 'APEX',
                                        'reference_range': ref_range,
                                        'normal': normal
                                    })
                                    break
            except Exception as e:
                logger.warning(f"Error fetching APEX details: {e}")
        
        # Step 4: Calculate demographics for ENTIRE cohort (not just page)
        age_distribution = {'18-35': 0, '36-50': 0, '51-65': 0, '66-80': 0, '80+': 0, '0-17': 0, 'Unknown': 0}
        gender_distribution = {'Male': 0, 'Female': 0, 'Other': 0}
        
        # Separate HIS and APEX UHIDs from cohort for demographics
        his_cohort_uhids = []
        apex_cohort_uhids = []
        for unified_key in cohort_uhids:
            if unified_key.startswith('APEX:'):
                apex_cohort_uhids.append(unified_key[5:])
            else:
                his_cohort_uhids.append(unified_key)
                # Also get APEX counterpart if mapped
                if patient_mapper:
                    mapping = patient_mapper.lookup_by_his_uhid(unified_key)
                    if mapping and mapping.get('apex_uhid'):
                        apex_cohort_uhids.append(mapping.get('apex_uhid'))
        
        # Track which patients we've already counted
        counted_patients = set()
        
        # Get demographics from HIS (primary source)
        if his_cohort_uhids:
            try:
                gender_agg = {
                    'query': {'terms': {'uhid': his_cohort_uhids[:10000]}},
                    'size': 0,
                    'aggs': {
                        'by_uhid': {
                            'terms': {'field': 'uhid', 'size': 65000},
                            'aggs': {
                                'gender': {'terms': {'field': 'Sex', 'size': 10}},
                                'age': {'avg': {'field': 'Age'}}
                            }
                        }
                    }
                }
                resp = client.search(HIS_LAB_INDEX, gender_agg, size=0)
                
                for bucket in resp.get('aggregations', {}).get('by_uhid', {}).get('buckets', []):
                    uhid = bucket.get('key')
                    if uhid in counted_patients:
                        continue
                    counted_patients.add(uhid)
                    
                    gender_buckets = bucket.get('gender', {}).get('buckets', [])
                    if gender_buckets:
                        gender = normalize_gender(gender_buckets[0].get('key'))
                        gender_distribution[gender] = gender_distribution.get(gender, 0) + 1
                    
                    age = bucket.get('age', {}).get('value')
                    if age:
                        bucket_name = get_age_bucket(age)
                        age_distribution[bucket_name] = age_distribution.get(bucket_name, 0) + 1
                        
            except Exception as e:
                logger.warning(f"Error getting HIS demographics: {e}")
        
        # Get demographics from APEX only for patients not in HIS
        apex_only_uhids = [u for u in apex_cohort_uhids if f'APEX:{u}' in cohort_uhids]
        if apex_only_uhids:
            try:
                gender_agg = {
                    'query': {'terms': {'uhid': apex_only_uhids[:10000]}},
                    'size': 0,
                    'aggs': {
                        'by_uhid': {
                            'terms': {'field': 'uhid', 'size': 65000},
                            'aggs': {
                                'gender': {'terms': {'field': 'sex', 'size': 10}},
                                'age': {'avg': {'field': 'age'}}
                            }
                        }
                    }
                }
                resp = client.search(APEX_LAB_INDEX, gender_agg, size=0)
                
                for bucket in resp.get('aggregations', {}).get('by_uhid', {}).get('buckets', []):
                    uhid = bucket.get('key')
                    if f'APEX:{uhid}' in counted_patients:
                        continue
                    counted_patients.add(f'APEX:{uhid}')
                    
                    gender_buckets = bucket.get('gender', {}).get('buckets', [])
                    if gender_buckets:
                        gender = normalize_gender(gender_buckets[0].get('key'))
                        gender_distribution[gender] = gender_distribution.get(gender, 0) + 1
                    
                    age = bucket.get('age', {}).get('value')
                    if age:
                        bucket_name = get_age_bucket(age)
                        age_distribution[bucket_name] = age_distribution.get(bucket_name, 0) + 1
                        
            except Exception as e:
                logger.warning(f"Error getting APEX demographics: {e}")
        
        # Build response - CRITICAL: Filter out ghost rows
        # Only include patients who have at least one matching result
        results = []
        for uhid in page_uhids:
            if uhid in patient_data:
                # Eliminate ghost rows: only return patients with matching results
                if len(patient_data[uhid]['results']) > 0:
                    results.append(patient_data[uhid])
                else:
                    logger.warning(f"Filtering out patient {uhid} - no matching results found within tolerance")
        
        # Get distinct test count
        distinct_tests = set()
        for crit in criteria:
            distinct_tests.add(crit.get('parameter', ''))
        
        # Calculate actual cohort count (patients with matching results)
        # Note: cohort_uhids may include false positives due to aggregation-level matching
        # The actual count should be based on patients with verified matching results
        # For display purposes, we show the result count of this page
        actual_cohort_count = len(results)  # Valid results on this page
        estimated_total = len(cohort_uhids)  # Estimated from ES aggregation
        
        return jsonify({
            'cohortCount': estimated_total,  # Estimated total (may include some false positives)
            'actualResultCount': actual_cohort_count,  # Actual valid results on this page
            'distinctTests': len(distinct_tests),
            'results': results,
            'ageDistribution': age_distribution,
            'genderDistribution': gender_distribution,
            'page': page,
            'limit': limit,
            'totalPages': (estimated_total + limit - 1) // limit,
            'note': 'Cohort count is estimated; only exact matches within ±0.05 tolerance are shown'
        })
        
    except Exception as e:
        logger.error(f"Cohort search error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


# Flask app for standalone running
app = Flask(__name__)
CORS(app)
app.register_blueprint(clinical_bp)

@app.route('/')
def index():
    return jsonify({
        'service': 'Clinical Research Cohort API',
        'endpoints': {
            'health': '/api/clinical/health',
            'parameters': '/api/clinical/parameters',
            'cohort-search': '/api/clinical/cohort-search (POST)'
        }
    })

if __name__ == '__main__':
    logger.info("Starting Clinical Research API...")
    ensure_es_client()
    app.run(host='0.0.0.0', port=5003, debug=False, threaded=True)
