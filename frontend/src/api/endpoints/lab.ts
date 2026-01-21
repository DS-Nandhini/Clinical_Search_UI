import { apiClient } from '../client';
import type { LabSearchParams, LabSearchResponse, HealthCheckResponse } from '@/types/api';

/**
 * Lab Results API endpoints
 * Connects to Flask backend for Elasticsearch queries
 */
export const labApi = {
  /**
   * Search lab results with filters
   * @param params - Search parameters
   */
  search: async (params: LabSearchParams): Promise<LabSearchResponse> => {
    const response = await apiClient.get<LabSearchResponse>('/search', { params });
    return response.data;
  },

  /**
   * Search lab results via POST (for complex queries)
   * @param params - Search parameters
   */
  searchPost: async (params: LabSearchParams): Promise<LabSearchResponse> => {
    const formData = new FormData();
    Object.entries(params).forEach(([key, value]) => {
      if (value) formData.append(key, value);
    });
    const response = await apiClient.post<LabSearchResponse>('/search', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Get health check status
   */
  healthCheck: async (): Promise<HealthCheckResponse> => {
    const response = await apiClient.get<HealthCheckResponse>('/health');
    return response.data;
  },
};
