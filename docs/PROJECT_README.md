# 🏥 MediCore EMR - Lab Results Search Application

A modern, full-stack Electronic Medical Records (EMR) application for searching and viewing lab results, built with React, TypeScript, Flask, and Elasticsearch.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![React](https://img.shields.io/badge/React-18.3-61DAFB.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6.svg)
![Flask](https://img.shields.io/badge/Flask-3.x-000000.svg)

## ✨ Features

### 🎯 Core Functionality

- **Global UHID Search** - Primary search by Unique Health ID
- **Patient Demographics Display** - Comprehensive patient information
- **Advanced Lab Search** - Multi-parameter filtering
- **Lab Results Table** - Sortable, color-coded results
- **Export to CSV** - Download search results
- **Real-time Statistics** - Summary of Normal/High/Low results

### 🎨 UI/UX Features

- **EMR-Style Sidebar Navigation** - Collapsible, professional medical interface
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Loading States** - Smooth loading indicators
- **Empty States** - User-friendly no-data messages
- **Error Handling** - Graceful error messages
- **Color-Coded Status** - Visual indicators for test results
- **Professional Theme** - Medical-grade color scheme

## 🚀 Quick Start

### Prerequisites

**Backend**:
- Python 3.8+
- Elasticsearch 8.x+

**Frontend**:
- Node.js 18+
- npm 9+

### Installation

**Backend**:
```bash
pip install -r requirements_lab_search.txt
cp .env.example .env
# Edit .env with your configuration
python lab_search_app.py
```

**Frontend**:
```bash
cd frontend
npm install
npm run dev
```

Visit: `http://localhost:5173`

## 📖 Documentation

- **[API Documentation](./API_DOCUMENTATION.md)** - Complete API reference with examples
- **[Frontend Guide](./FRONTEND_GUIDE.md)** - Frontend development guide

## 🏗️ Project Structure

```
DataLake_ElasticSearch/
├── frontend/                  # React TypeScript application
│   ├── src/
│   │   ├── components/       # Reusable components
│   │   ├── pages/           # Page components
│   │   ├── api/             # API integration
│   │   └── types/           # TypeScript types
│   └── package.json
├── lab_search_app.py         # Flask backend
├── API_DOCUMENTATION.md      # API docs
└── FRONTEND_GUIDE.md         # Frontend docs
```

## 📷 Screenshots

### Dashboard
- Global UHID search bar
- Patient demographics header
- Advanced search filters
- Lab results table with sorting

### Features Implemented

✅ Sidebar Navigation (Lab Results, Patient Demographics, MRI, CT Scan, Other Reports)  
✅ Patient Header with demographics  
✅ Lab Results Table with color-coded statuses  
✅ Advanced search filters  
✅ Export to CSV  
✅ Summary statistics

## 🔌 API Endpoints

### Search Lab Results
```http
GET/POST /search?uhid=1234567&date_from=2025-01-01
```

### Health Check
```http
GET /health
```

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for complete details.

## 🛠️ Technologies

- **Frontend**: React, TypeScript, Tailwind CSS, React Query, Zustand
- **Backend**: Flask, Python
- **Database**: Elasticsearch
- **Build Tool**: Vite

## 📞 Support

For issues or questions, check the documentation files or contact the development team.

---

**Version**: 1.0.0  
**Last Updated**: December 17, 2025
