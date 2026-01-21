// Clinical Search API Service
const API_BASE_URL = 'http://localhost:5001';

export interface ClinicalSearchParams {
  parameter: string;
  operator?: string;
  value?: number;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

export interface ClinicalRecord {
  uhid: string;
  patient_name: string;
  age?: number;
  gender: string;
  parameter: string;
  value: string | number;
  unit?: string;
  date: string;
  reference_range?: string;
  source: 'HIS' | 'APEX';
}

export interface MultiParameterSearchRequest {
  parameters: Array<{
    parameter: string;
    operator?: string;
    value?: number;
  }>;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

class ClinicalSearchAPI {
  /**
   * Check if API is healthy
   */
  async health(): Promise<{ status: string; elasticsearch: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`);
      if (!response.ok) throw new Error('API health check failed');
      return response.json();
    } catch (err) {
      return { status: 'unhealthy', elasticsearch: 'disconnected' };
    }
  }

  /**
   * Get list of available lab test parameters
   */
  async getParameters(): Promise<{ parameters: string[]; total: number }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/test/list`);
      if (!response.ok) throw new Error('Failed to fetch parameters');
      const data = await response.json();
      
      // API returns { tests: [{ item_name: "...", source: "...", count: ... }] }
      const parameters = (data.tests || []).map((test: any) => test.item_name);
      return { parameters, total: parameters.length };
    } catch (err) {
      console.error('Failed to fetch parameters:', err);
      return { parameters: [], total: 0 };
    }
  }

  /**
   * Search lab results by test name using /api/test/search
   */
  async searchByParameter(params: {
    parameter: string;
    operator?: string;
    value?: number;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ results: ClinicalRecord[]; total: number }> {
    try {
      // Build query string
      const queryParams = new URLSearchParams();
      queryParams.append('test_name', params.parameter);
      
      if (params.operator && params.value !== undefined) {
        queryParams.append('operator', params.operator);
        queryParams.append('value', params.value.toString());
      }
      
      if (params.dateFrom) queryParams.append('date_from', params.dateFrom);
      if (params.dateTo) queryParams.append('date_to', params.dateTo);
      
      const response = await fetch(`${API_BASE_URL}/api/test/search?${queryParams.toString()}`);
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to search');
      }
      
      const data = await response.json();
      
      // Transform API response to match our interface
      const results: ClinicalRecord[] = (data.results || []).map((item: any) => ({
        uhid: item.uhid || '',
        patient_name: item.patient_name || '',
        age: item.age,
        gender: item.gender || item.sex || '',
        parameter: item.item_name || item.test_name || params.parameter,
        value: item.result_value || item.result || item.value || '',
        unit: item.unit || item.unit_name || '',
        date: item.result_date || item.test_date || '',
        reference_range: item.reference_range || '',
        source: item.source || 'HIS',
      }));
      
      return { results, total: results.length };
    } catch (err) {
      console.error('Search failed:', err);
      throw err;
    }
  }

  /**
   * Multi-parameter search
   */
  async multiParameterSearch(request: MultiParameterSearchRequest): Promise<{ results: ClinicalRecord[]; total: number }> {
    try {
      // For multi-parameter, we'll search each parameter and combine results
      const allResults: ClinicalRecord[] = [];
      
      for (const param of request.parameters) {
        const searchResult = await this.searchByParameter({
          parameter: param.parameter,
          operator: param.operator,
          value: param.value,
          dateFrom: request.dateFrom,
          dateTo: request.dateTo,
        });
        allResults.push(...searchResult.results);
      }
      
      // Group by patient and filter to only include patients with ALL parameters
      const patientGroups = new Map<string, ClinicalRecord[]>();
      allResults.forEach(record => {
        const key = `${record.uhid}-${record.date}`;
        if (!patientGroups.has(key)) {
          patientGroups.set(key, []);
        }
        patientGroups.get(key)!.push(record);
      });
      
      // Filter to only include patients with all requested parameters
      const filteredResults: ClinicalRecord[] = [];
      patientGroups.forEach((records) => {
        const hasAllParameters = request.parameters.every(param => 
          records.some(r => r.parameter.toLowerCase().includes(param.parameter.toLowerCase()))
        );
        if (hasAllParameters) {
          filteredResults.push(...records);
        }
      });
      
      return { results: filteredResults, total: filteredResults.length };
    } catch (err) {
      console.error('Multi-parameter search failed:', err);
      throw err;
    }
  }
}

export const clinicalSearchAPI = new ClinicalSearchAPI();
