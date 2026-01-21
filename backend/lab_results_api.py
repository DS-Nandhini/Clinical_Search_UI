"""
Lab Results API - Standalone Test-based Search
Provides endpoints for lab results browsing without UHID requirement
Groups data hierarchically: Test → Date → Parameters
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from es_client import ElasticsearchClient
from dotenv import load_dotenv
import os
import logging
from datetime import datetime
from collections import defaultdict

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


def determine_status(result_value, reference_range, normal_flag):
    """
    Determine parameter status based on reference range
    Returns: 'NORMAL', 'HIGH', or 'LOW'
    """
    # If normal flag is explicitly set
    if normal_flag:
        normal_flag_upper = str(normal_flag).upper()
        if 'NORMAL' in normal_flag_upper or 'N' == normal_flag_upper:
            return 'NORMAL'
        elif 'HIGH' in normal_flag_upper or 'H' in normal_flag_upper:
            return 'HIGH'
        elif 'LOW' in normal_flag_upper or 'L' in normal_flag_upper:
            return 'LOW'
    
    # Try to parse reference range and compare
    try:
        if not reference_range or not result_value:
            return 'NORMAL'
        
        # Convert result to float
        result_float = float(str(result_value).replace(',', ''))
        
        # Parse reference range (e.g., "13.0-17.0", "< 5.0", "> 10")
        ref_str = str(reference_range).strip()
        
        if '-' in ref_str:
            parts = ref_str.split('-')
            if len(parts) == 2:
                lower = float(parts[0].strip())
                upper = float(parts[1].strip())
                
                if result_float < lower:
                    return 'LOW'
                elif result_float > upper:
                    return 'HIGH'
                else:
                    return 'NORMAL'
        
        # Handle < or > operators
        if '<' in ref_str:
            max_val = float(ref_str.replace('<', '').strip())
            return 'HIGH' if result_float >= max_val else 'NORMAL'
        
        if '>' in ref_str:
            min_val = float(ref_str.replace('>', '').strip())
            return 'LOW' if result_float <= min_val else 'NORMAL'
            
    except (ValueError, TypeError):
        pass
    
    return 'NORMAL'


@app.route('/')
def index():
    """API information"""
    return jsonify({
        'message': 'Lab Results API - Test-based Browsing',
        'version': '1.0',
        'endpoints': {
            'health': '/health',
            'test_categories': '/api/lab-results/tests',
            'test_data': '/api/lab-results/<testName>/data',
            'test_report': '/api/lab-results/<testName>/report/<reportDate>'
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


@app.route('/api/lab-results/tests', methods=['GET'])
def get_test_categories():
    """
    Get list of available test categories
    Returns unique test names with their categories
    """
    client = ensure_es_client()
    if not client:
        return jsonify({'error': 'Elasticsearch not connected', 'tests': []}), 500
    
    try:
        # Get unique test names from HIS index
        query = {
            "size": 0,
            "aggs": {
                "unique_tests": {
                    "terms": {
                        "field": "item_name",
                        "size": 100
                    }
                }
            }
        }
        
        response = client.search(HIS_LAB_INDEX, query, size=0)
        buckets = response.get('aggregations', {}).get('unique_tests', {}).get('buckets', [])
        
        # Map test names to categories
        test_categories = []
        category_mapping = {
            'LFT': 'BIOCHEMISTRY',
            'LIVER FUNCTION TEST': 'BIOCHEMISTRY',
            'CBP': 'HEMATOLOGY',
            'CBC': 'HEMATOLOGY',
            'COMPLETE BLOOD': 'HEMATOLOGY',
            'RFT': 'BIOCHEMISTRY',
            'RENAL': 'BIOCHEMISTRY',
            'KIDNEY': 'BIOCHEMISTRY',
            'HBA1C': 'BIOCHEMISTRY',
            'HEMOGLOBIN A1C': 'BIOCHEMISTRY',
            'LIPID': 'BIOCHEMISTRY',
            'CHOLESTEROL': 'BIOCHEMISTRY',
            'THYROID': 'BIOCHEMISTRY',
            'TFT': 'BIOCHEMISTRY',
        }
        
        for bucket in buckets:
            test_name = bucket['key']
            test_upper = test_name.upper()
            
            # Determine category
            category = 'OTHER'
            for key, cat in category_mapping.items():
                if key in test_upper:
                    category = cat
                    break
            
            # Create test code (abbreviation)
            test_code = test_name.upper().replace(' ', '_')[:10]
            
            test_categories.append({
                'code': test_code,
                'name': test_name,
                'category': category,
                'description': f'{test_name} analysis',
                'count': bucket['doc_count']
            })
        
        logger.info(f"Returning {len(test_categories)} test categories")
        return jsonify({'tests': test_categories})
    
    except Exception as e:
        logger.error(f"Error fetching test categories: {e}")
        return jsonify({'error': str(e), 'tests': []}), 500


@app.route('/api/lab-results/<test_name>/data', methods=['GET'])
def get_test_data(test_name):
    """
    Get all test instances for a specific test across all dates
    Returns data grouped by date with parameters
    
    Query parameters:
    - limit: Max number of records (default 100)
    """
    client = ensure_es_client()
    if not client:
        return jsonify({'error': 'Elasticsearch not connected'}), 500
    
    limit = int(request.args.get('limit', 100))
    
    try:
        # Search HIS index for this test
        query = {
            "query": {
                "match": {
                    "item_name": {
                        "query": test_name,
                        "operator": "and"
                    }
                }
            },
            "sort": [
                {"result_datetime": {"order": "desc"}}
            ],
            "size": limit
        }
        
        response = client.search(HIS_LAB_INDEX, query, size=limit)
        hits = response.get('hits', {}).get('hits', [])
        
        # Group by date
        date_groups = defaultdict(list)
        
        for hit in hits:
            source = hit.get('_source', {})
            
            # Extract date from datetime
            result_datetime = source.get('result_datetime', '')
            report_date = result_datetime.split('T')[0] if 'T' in result_datetime else result_datetime.split(' ')[0]
            
            # Determine status
            status = determine_status(
                source.get('result'),
                source.get('reference_range'),
                source.get('normal')
            )
            
            # Create parameter object
            parameter = {
                'name': source.get('parameter_name', 'Unknown'),
                'value': source.get('result', ''),
                'unit': source.get('unit_name', ''),
                'referenceRange': source.get('reference_range', ''),
                'status': status,
                'reportDate': report_date
            }
            
            date_groups[report_date].append(parameter)
        
        # Convert to test instances
        test_instances = []
        for report_date, parameters in sorted(date_groups.items(), reverse=True):
            test_instances.append({
                'testName': test_name,
                'testFullName': test_name,
                'reportDate': report_date,
                'parameters': parameters
            })
        
        logger.info(f"Found {len(test_instances)} test instances for {test_name}")
        
        return jsonify({
            'testName': test_name,
            'testFullName': test_name,
            'instances': test_instances,
            'totalInstances': len(test_instances)
        })
    
    except Exception as e:
        logger.error(f"Error fetching test data: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/lab-results/<test_name>/report/<report_date>', methods=['GET'])
def get_test_report(test_name, report_date):
    """
    Get test parameters for a specific date
    NO cross-date mixing - strictly single date parameters
    """
    client = ensure_es_client()
    if not client:
        return jsonify({'error': 'Elasticsearch not connected'}), 500
    
    try:
        # Build date range query for exact date match
        query = {
            "query": {
                "bool": {
                    "must": [
                        {
                            "match": {
                                "item_name": {
                                    "query": test_name,
                                    "operator": "and"
                                }
                            }
                        },
                        {
                            "range": {
                                "result_datetime": {
                                    "gte": f"{report_date}T00:00:00",
                                    "lte": f"{report_date}T23:59:59"
                                }
                            }
                        }
                    ]
                }
            },
            "size": 100
        }
        
        response = client.search(HIS_LAB_INDEX, query, size=100)
        hits = response.get('hits', {}).get('hits', [])
        
        parameters = []
        for hit in hits:
            source = hit.get('_source', {})
            
            # Determine status
            status = determine_status(
                source.get('result'),
                source.get('reference_range'),
                source.get('normal')
            )
            
            parameters.append({
                'name': source.get('parameter_name', 'Unknown'),
                'value': source.get('result', ''),
                'unit': source.get('unit_name', ''),
                'referenceRange': source.get('reference_range', ''),
                'status': status,
                'reportDate': report_date
            })
        
        logger.info(f"Found {len(parameters)} parameters for {test_name} on {report_date}")
        
        return jsonify({
            'testName': test_name,
            'testFullName': test_name,
            'reportDate': report_date,
            'parameters': parameters,
            'totalParameters': len(parameters)
        })
    
    except Exception as e:
        logger.error(f"Error fetching test report: {e}")
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    # Run the Flask app
    port = int(os.getenv('LAB_RESULTS_PORT', 5002))
    app.run(
        host='0.0.0.0',
        port=port,
        debug=True
    )
