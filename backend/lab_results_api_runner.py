"""
Lab Results API Runner
Starts the Flask API server for lab results browsing
"""

import sys
import os

# Add backend directory to path
sys.path.insert(0, os.path.dirname(__file__))

from lab_results_api import app

if __name__ == '__main__':
    port = int(os.getenv('LAB_RESULTS_PORT', 5002))
    print(f"\n{'='*60}")
    print(f"  Lab Results API Server Starting")
    print(f"{'='*60}")
    print(f"  Port: {port}")
    print(f"  URL: http://0.0.0.0:{port}")
    print(f"  Endpoints:")
    print(f"    - GET  /api/lab-results/tests")
    print(f"    - GET  /api/lab-results/<testName>/data")
    print(f"    - GET  /api/lab-results/<testName>/report/<date>")
    print(f"{'='*60}\n")
    
    app.run(
        host='0.0.0.0',
        port=port,
        debug=True
    )
