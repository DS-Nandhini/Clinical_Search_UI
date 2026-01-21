"""Custom Elasticsearch wrapper using requests for authentication compatibility"""
import requests
from requests.auth import HTTPBasicAuth
import json
import warnings
import logging
from urllib3.exceptions import InsecureRequestWarning

warnings.filterwarnings('ignore', category=InsecureRequestWarning)

logger = logging.getLogger(__name__)


class ElasticsearchClient:
    """Custom Elasticsearch client that uses requests library for better auth compatibility"""
    
    def __init__(self, host, username, password, verify_certs=False):
        self.host = host.rstrip('/')
        self.auth = HTTPBasicAuth(username, password)
        self.verify = verify_certs
        self.session = requests.Session()
        self.session.auth = self.auth
        self.session.verify = self.verify
    
    def info(self):
        """Get cluster info"""
        response = self.session.get(f"{self.host}/")
        response.raise_for_status()
        return response.json()
    
    def ping(self):
        """Test connection"""
        try:
            response = self.session.head(f"{self.host}/")
            return response.status_code in [200, 401]  # 401 means server is up
        except:
            return False
    
    def count(self, index):
        """Count documents in index"""
        response = self.session.get(f"{self.host}/{index}/_count")
        response.raise_for_status()
        return response.json()
    
    def search(self, index, body, size=1000, scroll=None):
        """Search documents"""
        params = {}
        
        # Only add size to params if not already in body
        if 'size' not in body and size is not None:
            params['size'] = size
            
        if scroll:
            params['scroll'] = scroll
            
        response = self.session.post(
            f"{self.host}/{index}/_search",
            json=body,
            params=params if params else None
        )
        if response.status_code >= 400:
            logger.error(f"Elasticsearch error response: {response.text}")
        response.raise_for_status()
        return response.json()
    
    def scroll(self, scroll_id, scroll='2m'):
        """Continue scrolling through results"""
        response = self.session.post(
            f"{self.host}/_search/scroll",
            json={"scroll": scroll, "scroll_id": scroll_id}
        )
        response.raise_for_status()
        return response.json()
    
    def clear_scroll(self, scroll_id):
        """Clear scroll context"""
        try:
            response = self.session.delete(
                f"{self.host}/_search/scroll",
                json={"scroll_id": scroll_id}
            )
            return response.json()
        except:
            pass  # Ignore errors when clearing scroll
    
    def indices_exists(self, index):
        """Check if index exists"""
        response = self.session.head(f"{self.host}/{index}")
        return response.status_code == 200

    def get_mapping(self, index):
        """Get index mapping"""
        response = self.session.get(f"{self.host}/{index}/_mapping")
        response.raise_for_status()
        return response.json()
