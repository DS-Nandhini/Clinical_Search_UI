# Lab Search Application - API Documentation

## Overview

This document provides comprehensive documentation for the Lab Search Application's REST API. The backend is built with Flask and connects to Elasticsearch for fast lab results retrieval.

**Base URL**: `http://localhost:5000` (Development)

**Technology Stack**:
- Backend: Flask (Python)
- Database: Elasticsearch
- Frontend: React + TypeScript + Vite

---

## Table of Contents

1. [Authentication](#authentication)
2. [API Endpoints](#api-endpoints)
3. [Data Models](#data-models)
4. [Error Handling](#error-handling)
5. [Examples](#examples)

---

## Authentication

Currently, the API does not require authentication for local development. In production, implement Bearer token authentication:

```http
Authorization: Bearer <your-api-token>
```

---

## API Endpoints

### 1. Search Lab Results

Search for lab results with various filter parameters.

**Endpoint**: `POST /search` or `GET /search`

**Methods**: `GET`, `POST`

**Description**: Search lab results by UHID, patient name, test parameters, and date range.

#### Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `uhid` | string | No | Patient's Unique Health ID (supports wildcard search) |
| `patient_name` | string | No | Patient's full or partial name |
| `test_id` | integer | No | Test/Item ID (exact match) |
| `test_name` | string | No | Test/Item name (partial match) |
| `parameter_id` | integer | No | Parameter ID (exact match) |
| `parameter_name` | string | No | Parameter name (partial match) |
| `normal` | string | No | Normal status: `N` (Normal), `H` (High), `L` (Low) |
| `date_from` | string (date) | No | Start date filter (ISO format: YYYY-MM-DD) |
| `date_to` | string (date) | No | End date filter (ISO format: YYYY-MM-DD) |

#### Response Format

```json
{
  "success": true,
  "total": 150,
  "results": [
    {
      "uhid": "1234567",
      "patient_name": "John Doe",
      "episode_type": "OPD",
      "age": "45",
      "sex": "M",
      "item_id": 101,
      "item_name": "Complete Blood Count",
      "parameter_id": 1001,
      "parameter_name": "Hemoglobin",
      "result": "14.5",
      "unit_name": "g/dL",
      "result_datetime": "2025-12-15T10:30:00",
      "reference_range": "13.5-17.5",
      "normal": "N"
    }
  ]
}
```

#### Example Requests

**GET Request**:
```http
GET /search?uhid=1234567&date_from=2025-01-01&date_to=2025-12-31
```

**POST Request** (Form Data):
```http
POST /search
Content-Type: application/x-www-form-urlencoded

uhid=1234567&patient_name=John&test_name=Blood&normal=N
```

**POST Request** (JSON - if enabled):
```http
POST /search
Content-Type: application/json

{
  "uhid": "1234567",
  "patient_name": "John Doe",
  "test_name": "Complete Blood Count",
  "date_from": "2025-01-01",
  "date_to": "2025-12-31"
}
```

---

### 2. Health Check

Check the application and Elasticsearch connection status.

**Endpoint**: `GET /health`

**Method**: `GET`

**Description**: Returns the health status of the application and Elasticsearch connection.

#### Response Format

```json
{
  "status": "running",
  "elasticsearch": "connected",
  "documents_indexed": 150000,
  "index": "lab-results"
}
```

#### Status Values

| Field | Values | Description |
|-------|--------|-------------|
| `status` | `running` | Application status |
| `elasticsearch` | `connected`, `disconnected` | ES connection status |
| `documents_indexed` | integer | Total documents in index |
| `index` | string | Elasticsearch index name |

#### Example Request

```http
GET /health
```

---

## Data Models

### LabResult

Complete lab result record from Elasticsearch.

```typescript
interface LabResult {
  uhid: string;                 // Patient Unique Health ID
  patient_name: string;         // Patient full name
  episode_type: string;         // Visit type (OPD, IPD, Emergency)
  age: string;                  // Patient age
  sex: string;                  // Patient gender (M/F)
  item_id: string | number;     // Test/Item unique identifier
  item_name: string;            // Test/Item name
  parameter_id: string | number;// Parameter unique identifier
  parameter_name: string;       // Parameter name
  result: string;               // Test result value
  unit_name: string;            // Result unit of measurement
  result_datetime: string;      // Result timestamp (ISO 8601)
  reference_range: string;      // Normal reference range
  normal: string;               // Status: N (Normal), H (High), L (Low)
}
```

### LabSearchParams

Search filter parameters.

```typescript
interface LabSearchParams {
  uhid?: string;
  patient_name?: string;
  test_id?: string;
  test_name?: string;
  parameter_id?: string;
  parameter_name?: string;
  normal?: string;              // N, H, or L
  date_from?: string;           // YYYY-MM-DD
  date_to?: string;             // YYYY-MM-DD
}
```

### LabSearchResponse

API response format for search results.

```typescript
interface LabSearchResponse {
  success: boolean;
  total: number;
  results: LabResult[];
  error?: string;               // Present only if error occurred
}
```

---

## Error Handling

### Error Response Format

```json
{
  "error": "Error message description",
  "results": []
}
```

### HTTP Status Codes

| Status Code | Description |
|-------------|-------------|
| `200` | Success |
| `400` | Bad Request - Invalid parameters |
| `404` | Not Found - Endpoint doesn't exist |
| `500` | Internal Server Error - Server/ES issue |

### Common Errors

#### 1. Elasticsearch Connection Error

```json
{
  "error": "Elasticsearch connection not available",
  "results": []
}
```

**Status**: `500`

**Solution**: Check Elasticsearch server status and connection settings.

#### 2. Invalid Date Format

```json
{
  "error": "Invalid date format. Use YYYY-MM-DD",
  "results": []
}
```

**Status**: `400`

**Solution**: Ensure dates are in ISO format (YYYY-MM-DD).

#### 3. Search Query Error

```json
{
  "error": "Search execution failed: <detailed error>",
  "results": []
}
```

**Status**: `500`

**Solution**: Check Elasticsearch logs and query syntax.

---

## Examples

### Example 1: Search by UHID

**Request**:
```bash
curl -X GET "http://localhost:5000/search?uhid=1234567"
```

**Response**:
```json
{
  "success": true,
  "total": 25,
  "results": [
    {
      "uhid": "1234567",
      "patient_name": "Jane Smith",
      "episode_type": "OPD",
      "age": "32",
      "sex": "F",
      "item_id": 102,
      "item_name": "Lipid Profile",
      "parameter_id": 1002,
      "parameter_name": "Total Cholesterol",
      "result": "180",
      "unit_name": "mg/dL",
      "result_datetime": "2025-12-10T09:15:00",
      "reference_range": "< 200",
      "normal": "N"
    }
  ]
}
```

### Example 2: Search with Multiple Filters

**Request**:
```bash
curl -X POST "http://localhost:5000/search" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "patient_name=John&test_name=Blood&normal=H&date_from=2025-01-01&date_to=2025-12-31"
```

**Response**:
```json
{
  "success": true,
  "total": 5,
  "results": [
    {
      "uhid": "7654321",
      "patient_name": "John Anderson",
      "episode_type": "IPD",
      "age": "58",
      "sex": "M",
      "item_id": 101,
      "item_name": "Complete Blood Count",
      "parameter_id": 1003,
      "parameter_name": "White Blood Cells",
      "result": "15000",
      "unit_name": "/μL",
      "result_datetime": "2025-11-20T14:30:00",
      "reference_range": "4000-11000",
      "normal": "H"
    }
  ]
}
```

### Example 3: Search Abnormal Results

**Request**:
```bash
curl -X GET "http://localhost:5000/search?uhid=1234567&normal=H"
```

**Response**:
```json
{
  "success": true,
  "total": 3,
  "results": [
    {
      "uhid": "1234567",
      "patient_name": "Jane Smith",
      "episode_type": "OPD",
      "age": "32",
      "sex": "F",
      "item_id": 105,
      "item_name": "Thyroid Function Test",
      "parameter_id": 1010,
      "parameter_name": "TSH",
      "result": "8.5",
      "unit_name": "mIU/L",
      "result_datetime": "2025-12-15T11:00:00",
      "reference_range": "0.4-4.0",
      "normal": "H"
    }
  ]
}
```

### Example 4: Date Range Search

**Request**:
```bash
curl -X GET "http://localhost:5000/search?uhid=1234567&date_from=2025-12-01&date_to=2025-12-31"
```

### Example 5: Health Check

**Request**:
```bash
curl -X GET "http://localhost:5000/health"
```

**Response**:
```json
{
  "status": "running",
  "elasticsearch": "connected",
  "documents_indexed": 150000,
  "index": "lab-results"
}
```

---

## Frontend Integration

### Using with React/TypeScript

```typescript
import axios from 'axios';

const API_URL = 'http://localhost:5000';

// Search lab results
async function searchLabResults(params: LabSearchParams) {
  const response = await axios.get(`${API_URL}/search`, { params });
  return response.data;
}

// Health check
async function checkHealth() {
  const response = await axios.get(`${API_URL}/health`);
  return response.data;
}

// Usage
const results = await searchLabResults({
  uhid: '1234567',
  date_from: '2025-01-01',
  date_to: '2025-12-31'
});
```

---

## Configuration

### Environment Variables

Create a `.env` file in the project root:

```env
# Flask Configuration
FLASK_SECRET_KEY=your-secret-key-here
FLASK_DEBUG=False

# Elasticsearch Configuration
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=your-password
ELASTIC_API_KEY=your-api-key
ELASTIC_CA_CERT=/path/to/http_ca.crt

# Frontend URL (for CORS)
VITE_API_URL=http://localhost:5000
```

---

## Best Practices

1. **UHID Search**: Use UHID as the primary search key for best performance
2. **Date Ranges**: Always specify date ranges to limit result sets
3. **Pagination**: For large result sets, consider implementing pagination
4. **Caching**: Implement client-side caching for frequently accessed data
5. **Error Handling**: Always handle errors gracefully in the UI
6. **Connection Pooling**: Use connection pooling for Elasticsearch in production

---

## Rate Limiting

Currently, no rate limiting is implemented. For production:

- Implement rate limiting: 100 requests per minute per IP
- Use Redis for distributed rate limiting
- Return `429 Too Many Requests` when limit exceeded

---

## Support

For issues or questions:
- GitHub Issues: [Your Repository]
- Email: [Your Email]
- Documentation: [Your Docs URL]

---

**Last Updated**: December 17, 2025
**API Version**: 1.0.0
