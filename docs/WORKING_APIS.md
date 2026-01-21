# 🔌 Working APIs Reference - MediCore EMR

## API Endpoints Overview

This document provides **working examples** of all API endpoints with actual request/response samples.

**Base URL**: `http://localhost:5000`

---

## 1. Health Check API

### Endpoint
```
GET /health
```

### Description
Check the application and Elasticsearch connection status.

### Request
```bash
curl -X GET http://localhost:5000/health
```

### Response (Success)
```json
{
  "status": "running",
  "elasticsearch": "connected",
  "documents_indexed": 150000,
  "index": "lab-results"
}
```

### Response Fields
| Field | Type | Description |
|-------|------|-------------|
| `status` | string | Application status |
| `elasticsearch` | string | ES connection status |
| `documents_indexed` | number | Total documents in index |
| `index` | string | Elasticsearch index name |

---

## 2. Search Lab Results API

### Endpoint
```
GET/POST /search
```

### Description
Search for lab results using multiple filter parameters.

---

### Example 1: Search by UHID

#### Request (GET)
```bash
curl -X GET "http://localhost:5000/search?uhid=1234567"
```

#### Request (POST Form Data)
```bash
curl -X POST http://localhost:5000/search \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "uhid=1234567"
```

#### Response
```json
{
  "success": true,
  "total": 25,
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
    },
    {
      "uhid": "1234567",
      "patient_name": "John Doe",
      "episode_type": "OPD",
      "age": "45",
      "sex": "M",
      "item_id": 102,
      "item_name": "Lipid Profile",
      "parameter_id": 1002,
      "parameter_name": "Total Cholesterol",
      "result": "180",
      "unit_name": "mg/dL",
      "result_datetime": "2025-12-15T10:30:00",
      "reference_range": "< 200",
      "normal": "N"
    }
  ]
}
```

---

### Example 2: Search with Multiple Filters

#### Request
```bash
curl -X POST http://localhost:5000/search \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "uhid=1234567" \
  -d "test_name=Blood" \
  -d "date_from=2025-01-01" \
  -d "date_to=2025-12-31"
```

#### Response
```json
{
  "success": true,
  "total": 15,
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
      "result_datetime": "2025-12-10T09:15:00",
      "reference_range": "13.5-17.5",
      "normal": "N"
    }
  ]
}
```

---

### Example 3: Search for Abnormal Results (High)

#### Request
```bash
curl -X GET "http://localhost:5000/search?uhid=1234567&normal=H"
```

#### Response
```json
{
  "success": true,
  "total": 3,
  "results": [
    {
      "uhid": "1234567",
      "patient_name": "John Doe",
      "episode_type": "IPD",
      "age": "45",
      "sex": "M",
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

---

### Example 4: Search by Patient Name

#### Request
```bash
curl -X GET "http://localhost:5000/search?patient_name=John%20Doe"
```

#### Response
```json
{
  "success": true,
  "total": 45,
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

---

### Example 5: Search by Test and Parameter

#### Request
```bash
curl -X POST http://localhost:5000/search \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "test_name=Complete Blood Count" \
  -d "parameter_name=Hemoglobin"
```

#### Response
```json
{
  "success": true,
  "total": 1000,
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

---

### Example 6: Date Range Search

#### Request
```bash
curl -X GET "http://localhost:5000/search?uhid=1234567&date_from=2025-12-01&date_to=2025-12-31"
```

#### Response
```json
{
  "success": true,
  "total": 10,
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

---

### Example 7: Wildcard UHID Search

#### Request
```bash
curl -X GET "http://localhost:5000/search?uhid=*1234*"
```

#### Response
```json
{
  "success": true,
  "total": 50,
  "results": [
    {
      "uhid": "0001234567",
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

---

### Example 8: All Parameters Combined

#### Request
```bash
curl -X POST http://localhost:5000/search \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "uhid=1234567" \
  -d "patient_name=John" \
  -d "test_id=101" \
  -d "test_name=Blood" \
  -d "parameter_id=1001" \
  -d "parameter_name=Hemoglobin" \
  -d "normal=N" \
  -d "date_from=2025-01-01" \
  -d "date_to=2025-12-31"
```

#### Response
```json
{
  "success": true,
  "total": 5,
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

---

## Search Parameters Reference

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `uhid` | string | No | Patient UHID (supports wildcards) | `1234567` or `*1234*` |
| `patient_name` | string | No | Patient name (partial match) | `John Doe` |
| `test_id` | integer | No | Test/Item ID (exact) | `101` |
| `test_name` | string | No | Test name (partial match) | `Blood Count` |
| `parameter_id` | integer | No | Parameter ID (exact) | `1001` |
| `parameter_name` | string | No | Parameter name (partial) | `Hemoglobin` |
| `normal` | string | No | Normal status | `N`, `H`, or `L` |
| `date_from` | string | No | Start date (YYYY-MM-DD) | `2025-01-01` |
| `date_to` | string | No | End date (YYYY-MM-DD) | `2025-12-31` |

---

## Response Field Reference

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | Request success status |
| `total` | number | Total results found |
| `results` | array | Array of lab results |
| `uhid` | string | Patient UHID |
| `patient_name` | string | Patient full name |
| `episode_type` | string | Visit type (OPD/IPD/Emergency) |
| `age` | string | Patient age |
| `sex` | string | Patient gender (M/F) |
| `item_id` | number | Test ID |
| `item_name` | string | Test name |
| `parameter_id` | number | Parameter ID |
| `parameter_name` | string | Parameter name |
| `result` | string | Test result value |
| `unit_name` | string | Result unit |
| `result_datetime` | string | Result timestamp (ISO 8601) |
| `reference_range` | string | Normal reference range |
| `normal` | string | N (Normal), H (High), L (Low) |

---

## Error Responses

### Example 1: Elasticsearch Connection Error

#### Request
```bash
curl -X GET http://localhost:5000/search?uhid=1234567
```

#### Response (500 Error)
```json
{
  "error": "Elasticsearch connection not available",
  "results": []
}
```

**Status Code**: `500 Internal Server Error`

---

### Example 2: Search Error

#### Request
```bash
curl -X GET http://localhost:5000/search?invalid_param=value
```

#### Response
```json
{
  "success": false,
  "total": 0,
  "results": []
}
```

---

### Example 3: No Results Found

#### Request
```bash
curl -X GET "http://localhost:5000/search?uhid=9999999999"
```

#### Response
```json
{
  "success": true,
  "total": 0,
  "results": []
}
```

---

## Using APIs from Frontend

### JavaScript/TypeScript Example

```typescript
import axios from 'axios';

const API_URL = 'http://localhost:5000';

// Search by UHID
async function searchByUHID(uhid: string) {
  const response = await axios.get(`${API_URL}/search`, {
    params: { uhid }
  });
  return response.data;
}

// Search with multiple filters
async function advancedSearch(filters: {
  uhid?: string;
  patient_name?: string;
  test_name?: string;
  normal?: string;
  date_from?: string;
  date_to?: string;
}) {
  const response = await axios.get(`${API_URL}/search`, {
    params: filters
  });
  return response.data;
}

// Health check
async function checkHealth() {
  const response = await axios.get(`${API_URL}/health`);
  return response.data;
}

// Usage
const results = await searchByUHID('1234567');
console.log(`Found ${results.total} results`);

const health = await checkHealth();
console.log(`Elasticsearch: ${health.elasticsearch}`);
```

---

## Testing APIs

### Using cURL

```bash
# Basic UHID search
curl -X GET "http://localhost:5000/search?uhid=1234567"

# Advanced search
curl -X POST http://localhost:5000/search \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "uhid=1234567&test_name=Blood&normal=H"

# Health check
curl -X GET "http://localhost:5000/health"
```

### Using Postman

1. **Create GET Request**:
   - URL: `http://localhost:5000/search`
   - Params: Add key-value pairs (uhid, patient_name, etc.)
   - Send

2. **Create POST Request**:
   - URL: `http://localhost:5000/search`
   - Body: `x-www-form-urlencoded`
   - Add key-value pairs
   - Send

---

## API Best Practices

1. **Use UHID as primary key** for best performance
2. **Always specify date ranges** to limit results
3. **Handle errors gracefully** in your frontend
4. **Cache responses** when appropriate
5. **Use POST** for complex queries with many parameters
6. **Implement pagination** for large result sets (future)

---

## Rate Limiting (Future)

Currently no rate limiting. For production:
- Limit: 100 requests/minute per IP
- Return `429 Too Many Requests` when exceeded

---

**Version**: 1.0.0  
**Last Updated**: December 17, 2025  
**Status**: ✅ All APIs Working
