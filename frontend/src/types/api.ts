/**
 * API-related type definitions
 */

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  message: string;
  code: string;
  status: number;
  details?: Record<string, string[]>;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    name: string;
  };
  token: string;
  refreshToken: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

/**
 * Lab Results API Types (matching Flask backend)
 */
export interface LabResult {
  uhid: string;
  patient_name: string;
  episode_type: string;
  age: string;
  sex: string;
  item_id: string | number;
  item_name: string;
  parameter_id: string | number;
  parameter_name: string;
  result: string;
  unit_name: string;
  result_datetime: string;
  reference_range: string;
  normal: string;
}

export interface LabSearchParams {
  uhid?: string;
  patient_name?: string;
  test_id?: string;
  test_name?: string;
  parameter_id?: string;
  parameter_name?: string;
  normal?: string;
  date_from?: string;
  date_to?: string;
}

export interface LabSearchResponse {
  success: boolean;
  total: number;
  results: LabResult[];
  error?: string;
}

export interface HealthCheckResponse {
  status: string;
  elasticsearch: string;
  documents_indexed: number;
  index: string;
}
