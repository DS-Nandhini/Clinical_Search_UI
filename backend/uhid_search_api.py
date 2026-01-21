"""
UHID-based Lab Search API
Queries Elasticsearch to fetch lab results from HIS and Apex based on UHID
Handles patient mapping between HIS (8-digit) and Apex (10-digit) UHIDs
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from es_client import ElasticsearchClient
from dotenv import load_dotenv
import os
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv()

# Flask app configuration
app = Flask(__name__)
CORS(app)

# Elasticsearch Configuration
ES_HOST = os.getenv('ELASTIC_HOST', 'https://172.17.88.216:9200')
ES_USERNAME = os.getenv('ELASTIC_USERNAME', 'elastic')
ES_PASSWORD = os.getenv('ELASTIC_PASSWORD', '')

# Index names
HIS_LAB_INDEX = 'his_lab_v2'
APEX_LAB_INDEX = 'apex_lab_results_v1'
MAPPING_INDEX = 'patient_mapping_apex_his'


def get_elasticsearch_client():
    """Create and return Elasticsearch client"""
    try:
        es = ElasticsearchClient(
            host=ES_HOST,
            username=ES_USERNAME,
            password=ES_PASSWORD,
            verify_certs=False
        )
        
        # Verify connection
        info = es.info()
        logger.info(f"Connected to Elasticsearch cluster: {info.get('cluster_name', 'unknown')}")
        
        return es
    except Exception as e:
        logger.error(f"Elasticsearch connection error: {e}")
        return None


# Initialize Elasticsearch client
es_client = None

def ensure_es_client():
    """Ensure Elasticsearch client is connected"""
    global es_client
    if es_client is None:
        logger.info("Attempting to connect to Elasticsearch...")
        es_client = get_elasticsearch_client()
        if es_client:
            logger.info(f"Successfully connected to Elasticsearch: {ES_HOST}")
        else:
            logger.warning("Failed to connect to Elasticsearch.")
    return es_client


# Try initial connection
ensure_es_client()


@app.route('/')
def index():
    """API information"""
    return jsonify({
        'message': 'UHID Lab Search API',
        'version': '1.0',
        'endpoints': {
            'health': '/health',
            'uhid_search': '/api/uhid/search?uhid=<UHID>'
        }
    })


@app.route('/health')
def health():
    """Health check endpoint"""
    client = ensure_es_client()
    if client:
        try:
            info = client.info()
            return jsonify({
                'status': 'healthy',
                'elasticsearch': 'connected',
                'cluster': info.get('cluster_name', 'unknown')
            })
        except:
            pass
    
    return jsonify({
        'status': 'unhealthy',
        'elasticsearch': 'disconnected'
    }), 500


@app.route('/api/test/list', methods=['GET'])
def list_tests():
    """
    Get list of available test names from HIS index only
    HIS item_name is used as the standard naming for grouping
    """
    client = ensure_es_client()
    if not client:
        return jsonify({'error': 'Elasticsearch not connected', 'tests': []}), 500
    
    tests = []
    
    try:
        # Get unique test names from HIS only
        # Note: item_name is already keyword type in HIS index
        his_query = {
            "size": 0,
            "aggs": {
                "unique_tests": {
                    "terms": {
                        "field": "item_name",
                        "size": 500  # Increased to get more test names
                    }
                }
            }
        }
        his_response = client.search(HIS_LAB_INDEX, his_query, size=0)
        his_buckets = his_response.get('aggregations', {}).get('unique_tests', {}).get('buckets', [])
        logger.info(f"Found {len(his_buckets)} HIS test names")
        
        for bucket in his_buckets:
            tests.append({'item_name': bucket['key'], 'source': 'HIS', 'count': bucket['doc_count']})
        
        logger.info(f"Returning {len(tests)} test names from HIS index")
        return jsonify({'tests': tests})
    
    except Exception as e:
        logger.error(f"Error fetching test list: {e}")
        return jsonify({'error': str(e), 'tests': []}), 500


def validate_uhid(uhid):
    """
    Validate UHID format
    Returns: ('HIS', cleaned_uhid) or ('APEX', cleaned_uhid) or (None, None)
    
    HIS UHID: Alphanumeric (e.g., AIGG20771532) - auto-adds AIGG prefix if numeric only
    Apex UHID: 10-digit numeric (e.g., 1000129015)
    """
    if not uhid:
        return None, None
    
    # Clean UHID - remove spaces
    cleaned = uhid.strip().upper()
    
    if not cleaned:
        return None, None
    
    # Check if it's 10-digit numeric (Apex)
    if cleaned.isdigit() and len(cleaned) == 10:
        return 'APEX', cleaned
    
    # Check if it's 8-digit numeric (HIS without AIGG prefix) - auto-add prefix
    if cleaned.isdigit() and len(cleaned) == 8:
        return 'HIS', 'AIGG' + cleaned
    
    # Otherwise, treat as HIS (alphanumeric)
    # HIS UHIDs can be alphanumeric with varying lengths
    if len(cleaned) >= 4:  # Minimum reasonable UHID length
        return 'HIS', cleaned
    
    return None, None


def search_his_lab(uhid):
    """Search HIS lab results by UHID"""
    client = ensure_es_client()
    if not client:
        return []
    
    try:
        query = {
            "query": {
                "term": {
                    "uhid": uhid
                }
            },
            "sort": [
                {"ResultDatetime": {"order": "desc"}}
            ]
        }
        
        response = client.search(HIS_LAB_INDEX, query, size=1000)
        hits = response.get('hits', {}).get('hits', [])
        
        results = []
        for hit in hits:
            source = hit.get('_source', {})
            results.append(source)
        
        logger.info(f"Found {len(results)} HIS lab results for UHID: {uhid}")
        return results
    
    except Exception as e:
        logger.error(f"Error searching HIS lab: {e}")
        return []


def search_apex_lab(uhid):
    """Search Apex lab results by UHID"""
    client = ensure_es_client()
    if not client:
        return []
    
    try:
        query = {
            "query": {
                "term": {
                    "uhid": uhid
                }
            },
            "sort": [
                {"result_datetime": {"order": "desc"}}
            ]
        }
        
        response = client.search(APEX_LAB_INDEX, query, size=1000)
        hits = response.get('hits', {}).get('hits', [])
        
        results = []
        for hit in hits:
            source = hit.get('_source', {})
            results.append(source)
        
        logger.info(f"Found {len(results)} Apex lab results for UHID: {uhid}")
        return results
    
    except Exception as e:
        logger.error(f"Error searching Apex lab: {e}")
        return []


def get_mapping(uhid_type, uhid):
    """
    Get patient mapping between HIS and Apex
    uhid_type: 'HIS' or 'APEX'
    Returns: {'his_uhid': '', 'apex_uhid': ''} or None
    
    Note: Mapping index stores HIS UHIDs WITHOUT the AIGG prefix
    But HIS lab index stores UHIDs WITH the AIGG prefix
    """
    client = ensure_es_client()
    if not client:
        return None
    
    try:
        # Determine which field to search
        if uhid_type == 'HIS':
            search_field = 'his_uhid'
            # Remove AIGG prefix if present for mapping lookup
            search_value = uhid
            if uhid.upper().startswith('AIGG'):
                search_value = uhid[4:]  # Remove 'AIGG' prefix
            elif uhid.upper().startswith('AIGS'):
                search_value = uhid[4:]  # Remove 'AIGS' prefix
        else:  # APEX
            search_field = 'apex_uhid'
            search_value = uhid
        
        query = {
            "query": {
                "term": {
                    search_field: search_value
                }
            }
        }
        
        logger.info(f"Searching mapping: {search_field} = {search_value}")
        response = client.search(MAPPING_INDEX, query, size=1)
        hits = response.get('hits', {}).get('hits', [])
        
        if hits:
            mapping = hits[0].get('_source', {})
            logger.info(f"Found mapping for {uhid_type} UHID {uhid}: {mapping}")
            return mapping
        
        logger.info(f"No mapping found for {uhid_type} UHID: {uhid} (searched: {search_value})")
        return None
    
    except Exception as e:
        logger.error(f"Error getting patient mapping: {e}")
        return None


def search_test_name_his(test_name):
    """Search HIS lab results by test/parameter name"""
    client = ensure_es_client()
    if not client:
        return []
    
    try:
        query = {
            "query": {
                "bool": {
                    "should": [
                        {
                            "match": {
                                "item_name": {
                                    "query": test_name,
                                    "fuzziness": "AUTO"
                                }
                            }
                        },
                        {
                            "match": {
                                "parameter_name": {
                                    "query": test_name,
                                    "fuzziness": "AUTO"
                                }
                            }
                        }
                    ],
                    "minimum_should_match": 1
                }
            },
            "sort": [
                {"ResultDatetime": {"order": "desc"}}
            ]
        }
        
        response = client.search(HIS_LAB_INDEX, query, size=1000)
        hits = response.get('hits', {}).get('hits', [])
        
        results = []
        for hit in hits:
            source = hit.get('_source', {})
            source['_source_index'] = 'HIS'
            results.append(source)
        
        logger.info(f"Found {len(results)} HIS lab results for test name: {test_name}")
        return results
    
    except Exception as e:
        logger.error(f"Error searching HIS lab by test name: {e}")
        return []


def search_test_name_apex(test_name):
    """Search Apex lab results by test/parameter name"""
    client = ensure_es_client()
    if not client:
        return []
    
    try:
        query = {
            "query": {
                "bool": {
                    "should": [
                        {
                            "match": {
                                "item_name": {
                                    "query": test_name,
                                    "fuzziness": "AUTO"
                                }
                            }
                        },
                        {
                            "match": {
                                "parameter_name": {
                                    "query": test_name,
                                    "fuzziness": "AUTO"
                                }
                            }
                        }
                    ],
                    "minimum_should_match": 1
                }
            },
            "sort": [
                {"result_datetime": {"order": "desc"}}
            ]
        }
        
        response = client.search(APEX_LAB_INDEX, query, size=1000)
        hits = response.get('hits', {}).get('hits', [])
        
        results = []
        for hit in hits:
            source = hit.get('_source', {})
            source['_source_index'] = 'APEX'
            results.append(source)
        
        logger.info(f"Found {len(results)} Apex lab results for test name: {test_name}")
        return results
    
    except Exception as e:
        logger.error(f"Error searching Apex lab by test name: {e}")
        return []


@app.route('/api/test/search', methods=['GET'])
def test_name_search():
    """
    Test name search endpoint
    Query parameter: test_name
    
    Returns combined results from both HIS and Apex based on test/parameter name
    """
    # Get test name from query parameter
    test_name = request.args.get('test_name', '').strip()
    
    if not test_name:
        return jsonify({
            'error': 'Test name is required',
            'message': 'Please provide a test_name parameter'
        }), 400
    
    if len(test_name) < 2:
        return jsonify({
            'error': 'Test name too short',
            'message': 'Test name must be at least 2 characters'
        }), 400
    
    # Ensure Elasticsearch connection
    client = ensure_es_client()
    if not client:
        return jsonify({
            'error': 'Elasticsearch connection not available',
            'message': 'Could not connect to Elasticsearch'
        }), 500
    
    try:
        logger.info(f"Searching for test name: {test_name}")
        
        # Search both indexes simultaneously
        his_results = search_test_name_his(test_name)
        apex_results = search_test_name_apex(test_name)
        
        # Combine results
        combined_results = his_results + apex_results
        
        # Prepare response
        response_data = {
            'searchQuery': test_name,
            'totalResults': len(combined_results),
            'hisResults': len(his_results),
            'apexResults': len(apex_results),
            'results': combined_results
        }
        
        logger.info(f"Test name search completed: {len(combined_results)} total results")
        
        return jsonify(response_data)
    
    except Exception as e:
        logger.error(f"Error processing test name search: {e}")
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500


@app.route('/api/uhid/search', methods=['GET'])
def uhid_search():
    """
    Main UHID search endpoint
    Query parameter: uhid
    
    Returns combined results from HIS and Apex based on UHID
    """
    # Get UHID from query parameter
    uhid = request.args.get('uhid', '').strip()
    
    if not uhid:
        return jsonify({
            'error': 'UHID is required',
            'message': 'Please provide a UHID parameter'
        }), 400
    
    # Validate UHID
    uhid_type, cleaned_uhid = validate_uhid(uhid)
    
    if not uhid_type:
        return jsonify({
            'error': 'Invalid UHID format',
            'message': 'UHID must be alphanumeric (HIS) or 10 digits (Apex)'
        }), 400
    
    # Ensure Elasticsearch connection
    client = ensure_es_client()
    if not client:
        return jsonify({
            'error': 'Elasticsearch connection not available',
            'message': 'Could not connect to Elasticsearch'
        }), 500
    
    # Initialize response structure
    response_data = {
        'patientDetails': {
            'hisUhid': None,
            'apexUhid': None
        },
        'hisLabResults': [],
        'apexLabResults': []
    }
    
    try:
        if uhid_type == 'HIS':
            # Case 1: 8-digit UHID (HIS)
            logger.info(f"Processing HIS UHID: {cleaned_uhid}")
            
            # Set HIS UHID
            response_data['patientDetails']['hisUhid'] = cleaned_uhid
            
            # Query HIS lab results
            response_data['hisLabResults'] = search_his_lab(cleaned_uhid)
            
            # Check for Apex mapping
            mapping = get_mapping('HIS', cleaned_uhid)
            if mapping and mapping.get('apex_uhid'):
                apex_uhid = mapping['apex_uhid']
                response_data['patientDetails']['apexUhid'] = apex_uhid
                
                # Query Apex lab results
                response_data['apexLabResults'] = search_apex_lab(apex_uhid)
        
        else:  # APEX
            # Case 2: 10-digit UHID (Apex)
            logger.info(f"Processing Apex UHID: {cleaned_uhid}")
            
            # Set Apex UHID
            response_data['patientDetails']['apexUhid'] = cleaned_uhid
            
            # Query Apex lab results
            response_data['apexLabResults'] = search_apex_lab(cleaned_uhid)
            
            # Check for HIS mapping
            mapping = get_mapping('APEX', cleaned_uhid)
            if mapping and mapping.get('his_uhid'):
                his_uhid_from_mapping = mapping['his_uhid']
                # Add AIGG prefix if not present (mapping stores without prefix)
                if not his_uhid_from_mapping.upper().startswith('AIGG') and not his_uhid_from_mapping.upper().startswith('AIGS'):
                    his_uhid = 'AIGG' + his_uhid_from_mapping
                else:
                    his_uhid = his_uhid_from_mapping
                
                response_data['patientDetails']['hisUhid'] = his_uhid
                logger.info(f"Found HIS mapping: {his_uhid_from_mapping} -> searching with: {his_uhid}")
                
                # Query HIS lab results with the prefixed UHID
                response_data['hisLabResults'] = search_his_lab(his_uhid)
        
        # Add summary information
        response_data['summary'] = {
            'searchedUhid': cleaned_uhid,
            'searchedType': uhid_type,
            'totalHisResults': len(response_data['hisLabResults']),
            'totalApexResults': len(response_data['apexLabResults']),
            'hasMapping': response_data['patientDetails']['hisUhid'] is not None 
                         and response_data['patientDetails']['apexUhid'] is not None
        }
        
        logger.info(f"Search completed: {response_data['summary']}")
        
        return jsonify(response_data)
    
    except Exception as e:
        logger.error(f"Error processing UHID search: {e}")
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500


if __name__ == '__main__':
    # Run the Flask app
    port = int(os.getenv('PORT', 5001))
    app.run(
        host='0.0.0.0',
        port=port,
        debug=True
    )
