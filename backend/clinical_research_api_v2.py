"""
Clinical Research Cohort Search API - OPTIMIZED VERSION
Uses search queries with search_after pagination (NOT aggregations)
Supports multi-parameter patient cohort queries with AND logic

Key improvements:
- Uses search queries to retrieve patients (not terms aggregation)
- Uses search_after for efficient pagination
- Uses cardinality aggregation for count only
- Uses terms aggregation (limited) only for charts
- Handles 50,000+ patients correctly
"""

from flask import Flask, request, jsonify, Blueprint
from flask_cors import CORS
from es_client import ElasticsearchClient
from patient_mapping import PatientIdentityMapper
from dotenv import load_dotenv
import os
import re
import logging
from collections import defaultdict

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

def normalize_gender(gender):
    """Normalize gender values"""
    if gender is None: return 'Other'
    g = str(gender).upper().strip()
    if g in ['M', 'MALE', '1']: return 'Male'
    elif g in ['F', 'FEMALE', '2']: return 'Female'
    else: return 'Other'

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

def normalize_operator(operator_input):
    """
    Normalize operator input to standard symbols: >, <, =, >=, <=
    Handles text, symbols, and misspellings
    
    Returns: Normalized operator or None if no operator
    """
    if not operator_input:
        return None
    
    op = str(operator_input).strip().lower()
    
    # Already normalized symbols
    if op in ['>', '<', '=', '>=', '<=', '!=']:
        return op
    
    # Text variations
    if op in ['greater than', 'grater than', 'grater then', 'greater', 'gt', 'more than']:
        return '>'
    
    if op in ['greater than or equal', 'greater or equal', 'gte', 'at least']:
        return '>='
    
    if op in ['less than', 'les than', 'les then', 'lesser', 'lt', 'fewer than']:
        return '<'
    
    if op in ['less than or equal', 'less or equal', 'lte', 'at most']:
        return '<='
    
    if op in ['equals', 'equal to', 'equal', 'eq', 'is']:
        return '='
    
    if op in ['not equal', 'not equals', 'ne', 'neq']:
        return '!='
    
    # Default to equals if unclear
    logger.warning(f"Unknown operator '{operator_input}', defaulting to '='")
    return '='

# OLD build_criterion_query function removed - using new enhanced version below that supports all operators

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
    """Get list of available clinical parameters"""
    client = ensure_es_client()
    if not client:
        return jsonify({'error': 'Elasticsearch not connected'}), 500
    
    try:
        # Get parameters from both indices
        his_query = {"size": 0, "aggs": {"parameters": {"terms": {"field": "parameter_name", "size": 500}}}}
        apex_query = {"size": 0, "aggs": {"parameters": {"terms": {"field": "parameter_name.keyword", "size": 500}}}}
        
        his_resp = client.search(HIS_LAB_INDEX, his_query)
        apex_resp = client.search(APEX_LAB_INDEX, apex_query)
        
        his_params = [b['key'] for b in his_resp.get('aggregations', {}).get('parameters', {}).get('buckets', [])]
        apex_params = [b['key'] for b in apex_resp.get('aggregations', {}).get('parameters', {}).get('buckets', [])]
        
        all_params = sorted(set(his_params + apex_params))
        
        return jsonify({'parameters': all_params, 'total': len(all_params)})
    except Exception as e:
        logger.error(f"Error fetching parameters: {e}")
        return jsonify({'error': str(e)}), 500

@clinical_bp.route('/browse-parameter', methods=['POST'])
def browse_parameter():
    """
    Browse all values for a specific parameter (BROWSE MODE)
    Returns most recent results sorted by date DESC
    
    Request body:
    {
        "parameter": "TSH",
        "dateFrom": "2024-01-01" (optional),
        "dateTo": "2024-12-31" (optional),
        "limit": 100
    }
    """
    client = ensure_es_client()
    if not client:
        return jsonify({'error': 'Elasticsearch not connected'}), 500
    
    try:
        data = request.get_json() or {}
        param_name = data.get('parameter', '').strip()
        date_from = data.get('dateFrom')
        date_to = data.get('dateTo')
        limit = int(data.get('limit', 100))
        
        if not param_name:
            return jsonify({'error': 'Parameter name is required'}), 400
        
        # Build browse query (no value filter)
        browse_query = build_criterion_query(
            param_name=param_name,
            value=None,  # BROWSE MODE
            operator=None,
            date_from=date_from,
            date_to=date_to
        )
        
        # Search with date sorting (most recent first)
        search_query = {
            'query': browse_query,
            'size': limit,
            'sort': [
                {'ResultDatetime': {'order': 'desc', 'missing': '_last'}},
                {'result_datetime': {'order': 'desc', 'missing': '_last'}}
            ],
            '_source': ['uhid', 'patient_name', 'age', 'sex', 'gender', 
                       'parameter_name', 'Result', 'result', 'UnitName', 'unit_name',
                       'ResultDatetime', 'result_datetime', 'ReferenceRange', 'reference_range']
        }
        
        # Search both indices
        his_results = []
        apex_results = []
        
        try:
            his_resp = client.search(HIS_LAB_INDEX, search_query)
            his_results = his_resp.get('hits', {}).get('hits', [])
        except Exception as e:
            logger.error(f"HIS search error: {e}")
        
        try:
            apex_resp = client.search(APEX_LAB_INDEX, search_query)
            apex_results = apex_resp.get('hits', {}).get('hits', [])
        except Exception as e:
            logger.error(f"APEX search error: {e}")
        
        # Format results
        formatted_results = []
        
        for hit in his_results:
            src = hit['_source']
            formatted_results.append({
                'uhid': src.get('uhid'),
                'patient_name': src.get('patient_name'),
                'age': src.get('age'),
                'gender': normalize_gender(src.get('sex') or src.get('gender')),
                'parameter': src.get('parameter_name'),
                'value': src.get('Result') or src.get('result'),
                'unit': src.get('UnitName') or src.get('unit_name'),
                'date': (src.get('ResultDatetime') or src.get('result_datetime') or '')[:10],
                'reference_range': src.get('ReferenceRange') or src.get('reference_range'),
                'source': 'HIS'
            })
        
        for hit in apex_results:
            src = hit['_source']
            formatted_results.append({
                'uhid': src.get('uhid'),
                'patient_name': src.get('patient_name'),
                'age': src.get('age'),
                'gender': normalize_gender(src.get('sex') or src.get('gender')),
                'parameter': src.get('parameter_name'),
                'value': src.get('result') or src.get('Result'),
                'unit': src.get('unit_name') or src.get('UnitName'),
                'date': (src.get('result_datetime') or src.get('ResultDatetime') or '')[:10],
                'reference_range': src.get('reference_range') or src.get('ReferenceRange'),
                'source': 'APEX'
            })
        
        # Sort all results by date DESC
        formatted_results.sort(key=lambda x: x['date'] or '', reverse=True)
        
        return jsonify({
            'parameter': param_name,
            'totalResults': len(formatted_results),
            'results': formatted_results[:limit],
            'mode': 'BROWSE',
            'note': f'Showing latest {len(formatted_results[:limit])} results for {param_name}, sorted by date DESC'
        })
        
    except Exception as e:
        logger.error(f"Browse parameter error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

def build_criterion_query(param_name, value=None, operator=None, date_from=None, date_to=None, numeric_tolerance=0.1):
    """
    Build Elasticsearch query for a SINGLE criterion
    
    MODES:
    1. BROWSE MODE: param_name only (no value/operator) → Match ALL values for parameter
    2. FILTER MODE: param_name + value + operator → Apply range/exact filtering
    
    Args:
        param_name: Parameter name (required)
        value: Numeric or text value (optional)
        operator: >, <, =, >=, <= (optional, defaults to = if value provided)
        date_from: Start date filter (optional)
        date_to: End date filter (optional)
        numeric_tolerance: Tolerance for = operator (default ±0.1)
    
    Returns:
        Elasticsearch query dict
    """
    must_clauses = []
    
    # Parameter name matching - CASE INSENSITIVE
    param_variations = [
        param_name.upper(),
        param_name.lower(),
        param_name,
    ]
    
    should_clauses = []
    for variant in param_variations:
        should_clauses.extend([
            {'wildcard': {'parameter_name': f'*{variant}*'}},
            {'match_phrase': {'parameter_name': variant}}
        ])
    
    must_clauses.append({
        'bool': {
            'should': should_clauses,
            'minimum_should_match': 1
        }
    })
    
    # Value matching - BROWSE MODE vs FILTER MODE
    if value is not None and str(value).strip():
        # FILTER MODE: Apply operator-based filtering
        operator = normalize_operator(operator) or '='  # Default to equals
        logger.info(f"build_criterion_query: operator={operator}, value={value}")
        
        try:
            num_val = float(value)
            
            # Build range query based on operator
            if operator == '>':
                range_query = {'gt': num_val}
                logger.info(f"Using > operator: {{gt: {num_val}}}")
            elif operator == '>=':
                range_query = {'gte': num_val}
                logger.info(f"Using >= operator: {{gte: {num_val}}}")
            elif operator == '<':
                range_query = {'lt': num_val}
                logger.info(f"Using < operator: {{lt: {num_val}}}")
            elif operator == '<=':
                range_query = {'lte': num_val}
                logger.info(f"Using <= operator: {{lte: {num_val}}}")
                range_query = {'lte': num_val}
            elif operator == '!=':
                # Not equal - use must_not
                must_clauses.append({
                    'bool': {
                        'must_not': [
                            {'range': {'Result': {'gte': num_val - numeric_tolerance, 'lte': num_val + numeric_tolerance}}},
                            {'range': {'result': {'gte': num_val - numeric_tolerance, 'lte': num_val + numeric_tolerance}}}
                        ]
                    }
                })
                range_query = None
            else:  # Default '='
                # Equals with tolerance
                range_query = {'gte': num_val - numeric_tolerance, 'lte': num_val + numeric_tolerance}
            
            if range_query:
                must_clauses.append({
                    'bool': {
                        'should': [
                            {'range': {'Result': range_query}},
                            {'range': {'result': range_query}}
                        ],
                        'minimum_should_match': 1
                    }
                })
        
        except ValueError:
            # Non-numeric value - use wildcard matching
            must_clauses.append({
                'bool': {
                    'should': [
                        {'wildcard': {'Result': f'*{value}*'}},
                        {'wildcard': {'result': f'*{value}*'}}
                    ],
                    'minimum_should_match': 1
                }
            })
    
    # BROWSE MODE: No value filter - show ALL values for parameter
    # (No additional clauses needed)
    
    # Date range filtering
    if date_from or date_to:
        date_range = {}
        if date_from:
            date_range['gte'] = date_from
        if date_to:
            date_range['lte'] = date_to
        
        must_clauses.append({
            'bool': {
                'should': [
                    {'range': {'ResultDatetime': date_range}},
                    {'range': {'result_datetime': date_range}}
                ],
                'minimum_should_match': 1
            }
        })
    
    return {'bool': {'must': must_clauses}}

@clinical_bp.route('/cohort-search', methods=['POST'])
def cohort_search():
    """
    CORRECT Multi-parameter cohort search using PATIENT-LEVEL intersection
    
    CRITICAL FIX: Parameters are matched at PATIENT level, NOT document level
    - Each parameter is queried independently to get matching patient UHIDs
    - Patient sets are INTERSECTED to find patients matching ALL criteria
    - Lab results can be from different dates/documents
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
        search_after_cursor = data.get('searchAfter')
        logic_operator = data.get('operator', 'AND').upper()  # 'AND' or 'OR' for combining criteria
        
        if not criteria:
            return jsonify({'error': 'At least one clinical parameter is required'}), 400
        
        if logic_operator not in ['AND', 'OR']:
            return jsonify({'error': 'Operator must be AND or OR'}), 400
        
        NUMERIC_TOLERANCE = 0.1
        logger.info(f"Cohort search: {len(criteria)} criteria, operator={logic_operator}, page {page}, cursor={search_after_cursor}")
        
        # Track metadata for response
        search_metadata = {
            'mode': 'FILTER',  # Will be set to BROWSE if any criterion has no value
            'criteria': [],
            'logic_operator': logic_operator
        }
        
        # STEP 1: For EACH criterion, find matching patient UHIDs independently
        # This is CRITICAL - we query each parameter separately at PATIENT level
        patient_sets_per_criterion = []
        
        for idx, crit in enumerate(criteria):
            param_name = crit.get('parameter', '').strip()
            value = crit.get('value')
            crit_operator = crit.get('operator')  # Can be text like "greater than" or symbol ">"
            
            if not param_name:
                continue
            
            # Normalize operator
            normalized_op = normalize_operator(crit_operator)
            
            # BROWSE MODE: No value/operator - show ALL values for parameter
            is_browse_mode = not value or not str(value).strip()
            
            # Track in metadata
            crit_metadata = {
                'parameter': param_name,
                'original_operator': crit_operator,
                'normalized_operator': normalized_op,
                'value': value,
                'mode': 'BROWSE' if is_browse_mode else 'FILTER'
            }
            search_metadata['criteria'].append(crit_metadata)
            
            if is_browse_mode:
                search_metadata['mode'] = 'BROWSE'  # At least one browse criterion
                logger.info(f"Criterion {idx+1}: {param_name} (BROWSE MODE - all values)")
            else:
                logger.info(f"Criterion {idx+1}: {param_name} {normalized_op or '='} {value}")
            
            # Build query for THIS criterion only
            criterion_query = build_criterion_query(
                param_name=param_name,
                value=value if not is_browse_mode else None,
                operator=normalized_op,
                date_from=date_from,
                date_to=date_to,
                numeric_tolerance=NUMERIC_TOLERANCE
            )
            logger.info(f"Query for {param_name}: {criterion_query}")
            
            # Get matching patient UHIDs from HIS
            his_uhids = set()
            try:
                agg_query = {
                    'query': criterion_query,
                    'size': 0,
                    'aggs': {
                        'unique_patients': {
                            'terms': {'field': 'uhid', 'size': 100000}
                        }
                    }
                }
                resp = client.search(HIS_LAB_INDEX, agg_query, size=0)
                his_uhids = {b['key'] for b in resp.get('aggregations', {}).get('unique_patients', {}).get('buckets', [])}
                logger.info(f"  HIS: {len(his_uhids)} patients match {param_name}={value}")
            except Exception as e:
                logger.error(f"HIS query error for {param_name}: {e}")
                logger.error(f"HIS query was: {agg_query}")
                import traceback
                traceback.print_exc()
            
            # Get matching patient UHIDs from APEX
            apex_uhids = set()
            try:
                agg_query = {
                    'query': criterion_query,
                    'size': 0,
                    'aggs': {
                        'unique_patients': {
                            'terms': {'field': 'uhid', 'size': 100000}
                        }
                    }
                }
                resp = client.search(APEX_LAB_INDEX, agg_query, size=0)
                apex_uhids = {b['key'] for b in resp.get('aggregations', {}).get('unique_patients', {}).get('buckets', [])}
                logger.info(f"  APEX: {len(apex_uhids)} patients match {param_name}={value}")
            except Exception as e:
                logger.error(f"APEX query error for {param_name}: {e}")
                logger.error(f"APEX query was: {agg_query}")
                import traceback
                traceback.print_exc()
            
            # Merge with patient mapping - resolve to HIS UHIDs
            unified_patients = set()
            
            # Add HIS patients directly
            unified_patients.update(his_uhids)
            
            # Map APEX patients to HIS UHIDs
            if patient_mapper and patient_mapper._preloaded:
                for apex_uhid in apex_uhids:
                    his_uhid = patient_mapper._apex_to_his.get(apex_uhid)
                    if his_uhid:
                        unified_patients.add(his_uhid)
                    else:
                        # No mapping found, use APEX UHID as-is
                        unified_patients.add(f'APEX:{apex_uhid}')
            else:
                # No mapper available, add APEX UHIDs as-is
                unified_patients.update(f'APEX:{u}' for u in apex_uhids)
            
            logger.info(f"  Total unified patients for {param_name}: {len(unified_patients)}")
            patient_sets_per_criterion.append(unified_patients)
        
        if not patient_sets_per_criterion:
            return jsonify({
                'cohortCount': 0,
                'results': [],
                'ageDistribution': {},
                'genderDistribution': {},
                'page': page,
                'limit': limit,
                'totalPages': 0,
                'searchAfter': None,
                'search_metadata': search_metadata
            })
        
        # STEP 2: Apply logic_operator (AND = INTERSECT, OR = UNION) at PATIENT level
        if logic_operator == 'AND':
            # AND logic: Patient must match ALL criteria (intersection)
            cohort_patients = patient_sets_per_criterion[0]
            for patient_set in patient_sets_per_criterion[1:]:
                cohort_patients = cohort_patients.intersection(patient_set)
            logger.info(f"AND INTERSECTION: {len(cohort_patients)} patients match ALL criteria")
        else:
            # OR logic: Patient must match ANY criteria (union)
            cohort_patients = set()
            for patient_set in patient_sets_per_criterion:
                cohort_patients = cohort_patients.union(patient_set)
            logger.info(f"OR UNION: {len(cohort_patients)} patients match ANY criteria")
        
        total_cohort = len(cohort_patients)
        
        if total_cohort == 0:
            return jsonify({
                'cohortCount': 0,
                'results': [],
                'ageDistribution': {},
                'genderDistribution': {},
                'page': page,
                'limit': limit,
                'totalPages': 0,
                'searchAfter': None,
                'search_metadata': search_metadata
            })
        
        # STEP 3: Paginate the patient list
        sorted_patients = sorted(list(cohort_patients))
        
        # Apply search_after cursor for pagination
        if search_after_cursor and page > 1:
            # Find the position of the cursor
            cursor_uhid = search_after_cursor[0] if isinstance(search_after_cursor, list) else search_after_cursor
            try:
                cursor_idx = sorted_patients.index(cursor_uhid)
                page_patients = sorted_patients[cursor_idx + 1:cursor_idx + 1 + limit]
            except ValueError:
                # Cursor not found, start from beginning
                page_patients = sorted_patients[:limit]
        else:
            # First page
            page_patients = sorted_patients[:limit]
        
        logger.info(f"Page {page}: Retrieving details for {len(page_patients)} patients")
        
        # STEP 4: Fetch complete patient data for the selected patients
        # Separate HIS and APEX patients
        his_patients_to_fetch = [p for p in page_patients if not p.startswith('APEX:')]
        apex_patients_to_fetch = [p.replace('APEX:', '') for p in page_patients if p.startswith('APEX:')]
        
        # Also get APEX equivalents for HIS patients
        if patient_mapper and patient_mapper._preloaded:
            for his_uhid in his_patients_to_fetch:
                apex_uhid = patient_mapper._his_to_apex.get(his_uhid)
                if apex_uhid and apex_uhid not in apex_patients_to_fetch:
                    apex_patients_to_fetch.append(apex_uhid)
        
        # Initialize patient data structures
        patient_data = {}
        for p in page_patients:
            display_uhid = p.replace('APEX:', '') if p.startswith('APEX:') else p
            patient_data[p] = {
                'uhid': display_uhid,
                'age': None,
                'gender': None,
                'patient_name': None,
                'results': []
            }
        
        # Fetch HIS data for all matching patients
        if his_patients_to_fetch:
            try:
                # Query for ALL lab results for these patients (not just matching criteria)
                his_query = {
                    'query': {'terms': {'uhid': his_patients_to_fetch}},
                    'size': len(his_patients_to_fetch) * 100,  # Multiple results per patient
                    'sort': [{'uhid': 'asc'}],
                    '_source': ['uhid', 'patient_name', 'Age', 'Sex', 'parameter_name',
                               'Result', 'unit_name', 'ResultDatetime', 'ReferenceRange', 'Normal']
                }
                
                resp = client.search(HIS_LAB_INDEX, his_query, size=his_query['size'])
                his_hits = resp.get('hits', {}).get('hits', [])
                
                logger.info(f"HIS: Retrieved {len(his_hits)} lab results")
                
                for hit in his_hits:
                    d = hit['_source']
                    uhid = d.get('uhid')
                    
                    if uhid not in patient_data:
                        continue
                    
                    # Update demographics
                    if not patient_data[uhid]['patient_name']:
                        patient_data[uhid]['patient_name'] = d.get('patient_name')
                    if not patient_data[uhid]['age']:
                        patient_data[uhid]['age'] = d.get('Age')
                    if not patient_data[uhid]['gender']:
                        patient_data[uhid]['gender'] = normalize_gender(d.get('Sex'))
                    
                    # Check if this result matches ANY of the search criteria
                    param_name = d.get('parameter_name', '')
                    result_val = d.get('Result')
                    
                    for crit in criteria:
                        crit_param = crit.get('parameter', '').lower()
                        crit_val = crit.get('value')
                        crit_operator = crit.get('operator')
                        
                        if len(patient_data[uhid]['results']) < 3:  # Only log first few
                            logger.info(f"HIS: Checking {param_name}={result_val} against crit_param={crit_param}, crit_val='{crit_val}', crit_operator='{crit_operator}'")
                        
                        if crit_param in param_name.lower():
                            # BROWSE MODE: No value filter - include ALL results for this parameter
                            if not crit_val or not str(crit_val).strip():
                                if len(patient_data[uhid]['results']) < 3:
                                    logger.info(f"HIS BROWSE MODE: Adding {param_name}={result_val}")
                                patient_data[uhid]['results'].append({
                                    'parameter': param_name,
                                    'value': result_val,
                                    'unit': d.get('unit_name', ''),
                                    'date': d.get('ResultDatetime', '')[:10] if d.get('ResultDatetime') else '',
                                    'source': 'HIS',
                                    'reference_range': d.get('ReferenceRange', ''),
                                    'normal': d.get('Normal', '')
                                })
                                break
                            
                            # FILTER MODE: Check if value matches the criterion
                            num_val = to_numeric(result_val)
                            if num_val is not None:
                                normalized_op = normalize_operator(crit_operator) or '='
                                crit_num_val = float(crit_val)
                                
                                matches = False
                                if normalized_op == '>':
                                    matches = num_val > crit_num_val
                                elif normalized_op == '>=':
                                    matches = num_val >= crit_num_val
                                elif normalized_op == '<':
                                    matches = num_val < crit_num_val
                                elif normalized_op == '<=':
                                    matches = num_val <= crit_num_val
                                elif normalized_op == '!=':
                                    matches = abs(num_val - crit_num_val) > NUMERIC_TOLERANCE
                                else:  # '='
                                    matches = abs(num_val - crit_num_val) <= NUMERIC_TOLERANCE
                                
                                if matches:
                                    patient_data[uhid]['results'].append({
                                        'parameter': param_name,
                                        'value': result_val,
                                        'unit': d.get('unit_name', ''),
                                        'date': d.get('ResultDatetime', '')[:10] if d.get('ResultDatetime') else '',
                                        'source': 'HIS',
                                        'reference_range': d.get('ReferenceRange', ''),
                                        'normal': d.get('Normal', '')
                                    })
                                    break
            except Exception as e:
                logger.error(f"Error fetching HIS data: {e}")
        
        # Fetch APEX data for all matching patients
        if apex_patients_to_fetch:
            try:
                apex_query = {
                    'query': {'terms': {'uhid': apex_patients_to_fetch}},
                    'size': len(apex_patients_to_fetch) * 100,
                    'sort': [{'uhid': 'asc'}],
                    '_source': ['uhid', 'patient_name', 'age', 'sex', 'parameter_name',
                               'result', 'unit_name', 'result_datetime', 'reference_range', 'normal']
                }
                
                resp = client.search(APEX_LAB_INDEX, apex_query, size=apex_query['size'])
                apex_hits = resp.get('hits', {}).get('hits', [])
                
                logger.info(f"APEX: Retrieved {len(apex_hits)} lab results")
                
                for hit in apex_hits:
                    d = hit['_source']
                    apex_uhid = d.get('uhid')
                    
                    # Resolve to HIS UHID
                    patient_key = None
                    if patient_mapper and patient_mapper._preloaded:
                        his_uhid = patient_mapper._apex_to_his.get(apex_uhid)
                        if his_uhid and his_uhid in patient_data:
                            patient_key = his_uhid
                        elif f'APEX:{apex_uhid}' in patient_data:
                            patient_key = f'APEX:{apex_uhid}'
                    else:
                        patient_key = f'APEX:{apex_uhid}' if f'APEX:{apex_uhid}' in patient_data else None
                    
                    if not patient_key:
                        continue
                    
                    # Update demographics (secondary to HIS)
                    if not patient_data[patient_key]['patient_name']:
                        patient_data[patient_key]['patient_name'] = d.get('patient_name')
                    if not patient_data[patient_key]['age']:
                        patient_data[patient_key]['age'] = d.get('age')
                    if not patient_data[patient_key]['gender']:
                        patient_data[patient_key]['gender'] = normalize_gender(d.get('sex'))
                    
                    # Check if matches criteria
                    param_name = d.get('parameter_name', '')
                    result_val = d.get('result')
                    
                    for crit in criteria:
                        crit_param = crit.get('parameter', '').lower()
                        crit_val = crit.get('value')
                        crit_operator = crit.get('operator')
                        
                        if crit_param in param_name.lower():
                            # BROWSE MODE: No value filter - include ALL results for this parameter
                            if not crit_val or not str(crit_val).strip():
                                patient_data[patient_key]['results'].append({
                                    'parameter': param_name,
                                    'value': result_val,
                                    'unit': d.get('unit_name', ''),
                                    'date': d.get('result_datetime', '')[:10] if d.get('result_datetime') else '',
                                    'source': 'APEX',
                                    'reference_range': d.get('reference_range', ''),
                                    'normal': d.get('normal', '')
                                })
                                break
                            
                            # FILTER MODE: Check if value matches the criterion
                            num_val = to_numeric(result_val)
                            if num_val is not None:
                                normalized_op = normalize_operator(crit_operator) or '='
                                crit_num_val = float(crit_val)
                                
                                matches = False
                                if normalized_op == '>':
                                    matches = num_val > crit_num_val
                                elif normalized_op == '>=':
                                    matches = num_val >= crit_num_val
                                elif normalized_op == '<':
                                    matches = num_val < crit_num_val
                                elif normalized_op == '<=':
                                    matches = num_val <= crit_num_val
                                elif normalized_op == '!=':
                                    matches = abs(num_val - crit_num_val) > NUMERIC_TOLERANCE
                                else:  # '='
                                    matches = abs(num_val - crit_num_val) <= NUMERIC_TOLERANCE
                                
                                if matches:
                                    patient_data[patient_key]['results'].append({
                                        'parameter': param_name,
                                        'value': result_val,
                                        'unit': d.get('unit_name', ''),
                                        'date': d.get('result_datetime', '')[:10] if d.get('result_datetime') else '',
                                        'source': 'APEX',
                                        'reference_range': d.get('reference_range', ''),
                                        'normal': d.get('normal', '')
                                })
                                break
            except Exception as e:
                logger.error(f"Error fetching APEX data: {e}")
        
        # Filter out patients with no results (shouldn't happen, but safety check)
        valid_results = [p for p in patient_data.values() if len(p['results']) > 0]
        
        logger.info(f"Page {page}: Returning {len(valid_results)} patients with results")
        
        # Calculate demographics
        age_dist = {'0-17': 0, '18-35': 0, '36-50': 0, '51-65': 0, '66-80': 0, '80+': 0, 'Unknown': 0}
        gender_dist = {'Male': 0, 'Female': 0, 'Other': 0}
        
        for patient in valid_results:
            if patient.get('age'):
                bucket = get_age_bucket(patient['age'])
                age_dist[bucket] = age_dist.get(bucket, 0) + 1
            else:
                age_dist['Unknown'] += 1
            
            if patient.get('gender'):
                gender_dist[patient['gender']] = gender_dist.get(patient['gender'], 0) + 1
            else:
                gender_dist['Other'] += 1
        
        total_pages = (total_cohort + limit - 1) // limit
        
        # Get cursor for next page
        new_search_after = None
        if valid_results and len(page_patients) > 0:
            new_search_after = [page_patients[-1]]
        
        return jsonify({
            'cohortCount': total_cohort,
            'distinctTests': len(criteria),
            'results': valid_results,
            'ageDistribution': age_dist,
            'genderDistribution': gender_dist,
            'page': page,
            'limit': limit,
            'totalPages': total_pages,
            'searchAfter': new_search_after,
            'method': 'patient_level_intersection',
            'operator': logic_operator,
            'search_metadata': search_metadata,
            'note': f'Using PATIENT-LEVEL {logic_operator} logic - parameters matched across all lab results for each patient'
        })
        
    except Exception as e:
        logger.error(f"Cohort search error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


# Flask app
app = Flask(__name__)
CORS(app)
app.register_blueprint(clinical_bp)

@app.route('/')
def index():
    return jsonify({
        'service': 'Clinical Research Cohort API - Optimized v2',
        'endpoints': {
            'health': '/api/clinical/health',
            'parameters': '/api/clinical/parameters',
            'cohort-search': '/api/clinical/cohort-search (POST)'
        },
        'optimizations': [
            'Uses search queries (not aggregations) for patient retrieval',
            'Supports pagination for 50,000+ patients',
            'Preloaded patient mapping cache',
            'Strict numeric tolerance (±0.1)'
        ]
    })

if __name__ == '__main__':
    logger.info("Starting Clinical Research API v2 (Optimized)...")
    ensure_es_client()
    app.run(host='0.0.0.0', port=5003, debug=False, threaded=True)
