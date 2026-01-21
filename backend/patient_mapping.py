"""
Patient Identity Mapping Module
Provides bidirectional UHID lookup between HIS and APEX systems
using the patient_mapping_apex_his index.

Key concepts:
- HIS UHID format: "AIGG" + numeric (e.g., AIGG20004839)
- APEX UHID format: Numeric only (e.g., 2000004839)
- Mapping index stores: his_uhid (without AIGG prefix), apex_uhid
"""

import logging
from typing import Dict, List, Optional, Tuple, Set

logger = logging.getLogger(__name__)

MAPPING_INDEX = 'patient_mapping_apex_his'


class PatientIdentityMapper:
    """
    Handles bidirectional patient identity mapping between HIS and APEX systems.
    Uses preloaded in-memory cache for fast lookups.
    """
    
    def __init__(self, es_client, preload=True):
        """
        Initialize the mapper with an Elasticsearch client.
        
        Args:
            es_client: ElasticsearchClient instance
            preload: If True, preload all mappings into memory for fast lookups
        """
        self.es = es_client
        self._his_to_apex = {}  # his_numeric -> apex_uhid
        self._apex_to_his = {}  # apex_uhid -> his_numeric
        self._cache = {}  # Full mapping cache for detailed lookups
        self._preloaded = False
        
        if preload:
            self._preload_all_mappings()
    
    def _preload_all_mappings(self):
        """Preload all patient mappings into memory for fast lookups."""
        logger.info("Preloading patient mappings into memory...")
        try:
            # Use scroll API to fetch all mappings
            query = {"query": {"match_all": {}}, "size": 10000}
            scroll_id = None
            total_loaded = 0
            
            # Initial search
            resp = self.es.search(MAPPING_INDEX, query, size=10000, scroll='2m')
            scroll_id = resp.get('_scroll_id')
            hits = resp.get('hits', {}).get('hits', [])
            
            while hits:
                for hit in hits:
                    mapping = hit['_source']
                    his_numeric = mapping.get('his_uhid')
                    apex_uhid = mapping.get('apex_uhid')
                    
                    if his_numeric and apex_uhid:
                        self._his_to_apex[his_numeric] = apex_uhid
                        self._apex_to_his[apex_uhid] = his_numeric
                        self._cache[f'his:{his_numeric}'] = mapping
                        self._cache[f'apex:{apex_uhid}'] = mapping
                        total_loaded += 1
                
                # Get next batch
                if scroll_id:
                    resp = self.es.scroll(scroll_id, scroll='2m')
                    hits = resp.get('hits', {}).get('hits', [])
                else:
                    break
            
            # Clear scroll
            if scroll_id:
                try:
                    self.es.clear_scroll(scroll_id)
                except:
                    pass
            
            self._preloaded = True
            logger.info(f"Preloaded {total_loaded} patient mappings into memory")
            
        except Exception as e:
            logger.warning(f"Failed to preload mappings: {e}. Will use on-demand lookups.")
            self._preloaded = False
    
    def _strip_his_prefix(self, his_uhid: str) -> str:
        """
        Remove the AIGG prefix from HIS UHID.
        
        Args:
            his_uhid: Full HIS UHID (e.g., "AIGG20004839")
            
        Returns:
            Numeric part only (e.g., "20004839")
        """
        if his_uhid and his_uhid.upper().startswith('AIGG'):
            return his_uhid[4:]  # Remove 'AIGG' prefix
        return his_uhid
    
    def _add_his_prefix(self, numeric_id: str) -> str:
        """
        Add the AIGG prefix to create full HIS UHID.
        
        Args:
            numeric_id: Numeric UHID (e.g., "20004839")
            
        Returns:
            Full HIS UHID (e.g., "AIGG20004839")
        """
        if numeric_id and not numeric_id.upper().startswith('AIGG'):
            return f'AIGG{numeric_id}'
        return numeric_id
    
    def lookup_by_his_uhid(self, his_uhid: str) -> Optional[Dict]:
        """
        Look up mapping by HIS UHID.
        
        Args:
            his_uhid: HIS UHID (with or without AIGG prefix)
            
        Returns:
            Mapping dict with his_uhid, apex_uhid, patient names, or None if not found
        """
        numeric_id = self._strip_his_prefix(his_uhid)
        
        # Check cache
        cache_key = f'his:{numeric_id}'
        if cache_key in self._cache:
            return self._cache[cache_key]
        
        try:
            query = {
                'query': {'term': {'his_uhid': numeric_id}},
                'size': 1
            }
            result = self.es.search(MAPPING_INDEX, query)
            hits = result.get('hits', {}).get('hits', [])
            
            if hits:
                mapping = hits[0]['_source']
                self._cache[cache_key] = mapping
                # Also cache reverse lookup
                self._cache[f'apex:{mapping.get("apex_uhid")}'] = mapping
                return mapping
                
        except Exception as e:
            logger.warning(f"Error looking up HIS UHID {his_uhid}: {e}")
        
        return None
    
    def lookup_by_apex_uhid(self, apex_uhid: str) -> Optional[Dict]:
        """
        Look up mapping by APEX UHID.
        
        Args:
            apex_uhid: APEX UHID (numeric format)
            
        Returns:
            Mapping dict with his_uhid, apex_uhid, patient names, or None if not found
        """
        # Check cache
        cache_key = f'apex:{apex_uhid}'
        if cache_key in self._cache:
            return self._cache[cache_key]
        
        try:
            query = {
                'query': {'term': {'apex_uhid': apex_uhid}},
                'size': 1
            }
            result = self.es.search(MAPPING_INDEX, query)
            hits = result.get('hits', {}).get('hits', [])
            
            if hits:
                mapping = hits[0]['_source']
                self._cache[cache_key] = mapping
                # Also cache reverse lookup
                self._cache[f'his:{mapping.get("his_uhid")}'] = mapping
                return mapping
                
        except Exception as e:
            logger.warning(f"Error looking up APEX UHID {apex_uhid}: {e}")
        
        return None
    
    def get_unified_patient_ids(self, uhid: str) -> Dict[str, Optional[str]]:
        """
        Given any UHID (HIS or APEX), return both system IDs.
        
        Args:
            uhid: Any UHID (HIS with/without prefix, or APEX)
            
        Returns:
            Dict with 'his_uhid' (full with AIGG prefix) and 'apex_uhid'
        """
        result = {
            'his_uhid': None,
            'apex_uhid': None,
            'his_patient_name': None,
            'apex_patient_name': None,
            'mapped': False
        }
        
        # Determine if this is HIS or APEX format
        is_his = uhid.upper().startswith('AIGG') if uhid else False
        
        if is_his:
            # HIS UHID - look up APEX counterpart
            result['his_uhid'] = uhid.upper()
            mapping = self.lookup_by_his_uhid(uhid)
            if mapping:
                result['apex_uhid'] = mapping.get('apex_uhid')
                result['his_patient_name'] = mapping.get('his_patient_name')
                result['apex_patient_name'] = mapping.get('apex_patient_name')
                result['mapped'] = True
        else:
            # Could be APEX UHID or HIS numeric without prefix
            # Try APEX lookup first (more likely for numeric-only)
            mapping = self.lookup_by_apex_uhid(uhid)
            if mapping:
                result['apex_uhid'] = uhid
                result['his_uhid'] = self._add_his_prefix(mapping.get('his_uhid', ''))
                result['his_patient_name'] = mapping.get('his_patient_name')
                result['apex_patient_name'] = mapping.get('apex_patient_name')
                result['mapped'] = True
            else:
                # Maybe it's HIS numeric without prefix
                mapping = self.lookup_by_his_uhid(uhid)
                if mapping:
                    result['his_uhid'] = self._add_his_prefix(uhid)
                    result['apex_uhid'] = mapping.get('apex_uhid')
                    result['his_patient_name'] = mapping.get('his_patient_name')
                    result['apex_patient_name'] = mapping.get('apex_patient_name')
                    result['mapped'] = True
        
        return result
    
    def batch_lookup_his_uhids(self, his_uhids: List[str]) -> Dict[str, Optional[str]]:
        """
        Batch lookup APEX UHIDs for multiple HIS UHIDs.
        Uses preloaded cache for instant O(1) lookups.
        
        Args:
            his_uhids: List of HIS UHIDs (with or without AIGG prefix)
            
        Returns:
            Dict mapping HIS UHID -> APEX UHID (or None if not mapped)
        """
        result = {}
        
        # Fast path: use preloaded cache
        if self._preloaded:
            for uhid in his_uhids:
                numeric_id = self._strip_his_prefix(uhid)
                result[uhid] = self._his_to_apex.get(numeric_id)
            return result
        
        # Fallback: check cache first
        uncached = []
        for uhid in his_uhids:
            numeric_id = self._strip_his_prefix(uhid)
            cache_key = f'his:{numeric_id}'
            if cache_key in self._cache:
                mapping = self._cache[cache_key]
                result[uhid] = mapping.get('apex_uhid')
            else:
                uncached.append(uhid)
                result[uhid] = None
        
        if not uncached:
            return result
        
        # Batch query for uncached (limit to 10000 per query due to ES limits)
        try:
            numeric_ids = [self._strip_his_prefix(u) for u in uncached]
            # Process in batches of 10000
            batch_size = 10000
            for i in range(0, len(numeric_ids), batch_size):
                batch = numeric_ids[i:i + batch_size]
                query = {
                    'query': {'terms': {'his_uhid': batch}},
                    'size': min(len(batch), 10000)
                }
                resp = self.es.search(MAPPING_INDEX, query, size=min(len(batch), 10000))
                
                for hit in resp.get('hits', {}).get('hits', []):
                    mapping = hit['_source']
                    his_numeric = mapping.get('his_uhid')
                    apex_uhid = mapping.get('apex_uhid')
                    
                    # Update cache
                    self._cache[f'his:{his_numeric}'] = mapping
                    self._cache[f'apex:{apex_uhid}'] = mapping
                    
                    # Find matching original UHID and update result
                    for orig_uhid in uncached:
                        if self._strip_his_prefix(orig_uhid) == his_numeric:
                            result[orig_uhid] = apex_uhid
                            break
                        
        except Exception as e:
            logger.warning(f"Batch HIS lookup error: {e}")
        
        return result
    
    def batch_lookup_apex_uhids(self, apex_uhids: List[str]) -> Dict[str, Optional[str]]:
        """
        Batch lookup HIS UHIDs for multiple APEX UHIDs.
        Uses preloaded cache for instant O(1) lookups.
        
        Args:
            apex_uhids: List of APEX UHIDs (numeric format)
            
        Returns:
            Dict mapping APEX UHID -> HIS UHID (with AIGG prefix, or None if not mapped)
        """
        result = {}
        
        # Fast path: use preloaded cache
        if self._preloaded:
            for uhid in apex_uhids:
                his_numeric = self._apex_to_his.get(uhid)
                result[uhid] = self._add_his_prefix(his_numeric) if his_numeric else None
            return result
        
        # Fallback: check cache first
        uncached = []
        for uhid in apex_uhids:
            cache_key = f'apex:{uhid}'
            if cache_key in self._cache:
                mapping = self._cache[cache_key]
                result[uhid] = self._add_his_prefix(mapping.get('his_uhid', ''))
            else:
                uncached.append(uhid)
                result[uhid] = None
        
        if not uncached:
            return result
        
        # Batch query for uncached (limit to 10000 per query due to ES limits)
        try:
            batch_size = 10000
            for i in range(0, len(uncached), batch_size):
                batch = uncached[i:i + batch_size]
                query = {
                    'query': {'terms': {'apex_uhid': batch}},
                    'size': min(len(batch), 10000)
                }
                resp = self.es.search(MAPPING_INDEX, query, size=min(len(batch), 10000))
                
                for hit in resp.get('hits', {}).get('hits', []):
                    mapping = hit['_source']
                    apex_uhid = mapping.get('apex_uhid')
                    his_numeric = mapping.get('his_uhid')
                    
                    # Update cache
                    self._cache[f'apex:{apex_uhid}'] = mapping
                    self._cache[f'his:{his_numeric}'] = mapping
                    
                    # Update result
                    result[apex_uhid] = self._add_his_prefix(his_numeric)
                        
        except Exception as e:
            logger.warning(f"Batch APEX lookup error: {e}")
        
        return result
    
    def expand_uhid_set_to_both_systems(self, uhids: Set[str]) -> Tuple[Set[str], Set[str]]:
        """
        Given a set of UHIDs (mixed HIS/APEX), expand to get both system IDs.
        
        Args:
            uhids: Set of UHIDs (can be mix of HIS and APEX formats)
            
        Returns:
            Tuple of (his_uhids set, apex_uhids set) - expanded to include mapped counterparts
        """
        his_uhids = set()
        apex_uhids = set()
        
        for uhid in uhids:
            if uhid.upper().startswith('AIGG'):
                his_uhids.add(uhid.upper())
            else:
                # Could be APEX or HIS numeric
                apex_uhids.add(uhid)
        
        # Batch lookup to expand sets
        if his_uhids:
            his_to_apex = self.batch_lookup_his_uhids(list(his_uhids))
            for apex in his_to_apex.values():
                if apex:
                    apex_uhids.add(apex)
        
        if apex_uhids:
            apex_to_his = self.batch_lookup_apex_uhids(list(apex_uhids))
            for his in apex_to_his.values():
                if his:
                    his_uhids.add(his)
        
        return his_uhids, apex_uhids
    
    def clear_cache(self):
        """Clear the internal cache."""
        self._cache = {}


def merge_patient_records(his_records: List[Dict], apex_records: List[Dict], 
                          patient_mapping: Optional[Dict] = None) -> Dict:
    """
    Merge patient records from HIS and APEX into a unified patient record.
    
    Args:
        his_records: List of HIS lab result documents
        apex_records: List of APEX lab result documents
        patient_mapping: Optional mapping dict with patient names
        
    Returns:
        Unified patient record with merged results and source attribution
    """
    merged = {
        'uhid': None,
        'his_uhid': None,
        'apex_uhid': None,
        'patient_name': None,
        'age': None,
        'gender': None,
        'results': []
    }
    
    # Extract demographics from HIS records (primary source)
    for rec in his_records:
        if merged['his_uhid'] is None:
            merged['his_uhid'] = rec.get('uhid')
        if merged['patient_name'] is None:
            merged['patient_name'] = rec.get('patient_name')
        if merged['age'] is None:
            merged['age'] = rec.get('Age') or rec.get('age')
        if merged['gender'] is None:
            gender = rec.get('Sex') or rec.get('sex')
            if gender:
                merged['gender'] = 'Male' if str(gender) in ['1', 'M', 'Male'] else 'Female' if str(gender) in ['2', 'F', 'Female'] else 'Other'
        
        # Add result with source attribution
        param = rec.get('parameter_name') or rec.get('ParameterName')
        result = rec.get('Result') or rec.get('result')
        if param:
            merged['results'].append({
                'parameter': param,
                'value': result,
                'unit': rec.get('unit_name') or rec.get('UnitName', ''),
                'date': (rec.get('ResultDatetime') or rec.get('result_datetime', ''))[:10] if rec.get('ResultDatetime') or rec.get('result_datetime') else '',
                'source': 'HIS',
                'reference_range': rec.get('ReferenceRange') or rec.get('reference_range'),
                'normal': rec.get('Normal') or rec.get('normal')
            })
    
    # Add APEX records with source attribution
    for rec in apex_records:
        if merged['apex_uhid'] is None:
            merged['apex_uhid'] = rec.get('uhid') or rec.get('UHID')
        
        # Use APEX demographics only if HIS not available
        if merged['patient_name'] is None:
            merged['patient_name'] = rec.get('patient_name') or rec.get('PatientName')
        if merged['age'] is None:
            merged['age'] = rec.get('age') or rec.get('Age')
        if merged['gender'] is None:
            gender = rec.get('sex') or rec.get('Sex') or rec.get('gender') or rec.get('Gender')
            if gender:
                merged['gender'] = 'Male' if str(gender).lower() in ['male', 'm', '1'] else 'Female' if str(gender).lower() in ['female', 'f', '2'] else 'Other'
        
        param = rec.get('parameter_name') or rec.get('ParameterName')
        result = rec.get('result') or rec.get('Result')
        if param:
            merged['results'].append({
                'parameter': param,
                'value': result,
                'unit': rec.get('unit_name') or rec.get('UnitName', ''),
                'date': (rec.get('result_datetime') or rec.get('ResultDatetime', ''))[:10] if rec.get('result_datetime') or rec.get('ResultDatetime') else '',
                'source': 'APEX',
                'reference_range': rec.get('reference_range') or rec.get('ReferenceRange'),
                'normal': rec.get('normal') or rec.get('Normal')
            })
    
    # Use mapping for patient names if available
    if patient_mapping:
        merged['his_patient_name'] = patient_mapping.get('his_patient_name')
        merged['apex_patient_name'] = patient_mapping.get('apex_patient_name')
    
    # Set primary UHID (prefer HIS)
    merged['uhid'] = merged['his_uhid'] or merged['apex_uhid']
    
    return merged
