# Clinical Data Lake - System Architecture

## 🎯 Complete System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         USER BROWSER                                     │
│                     http://localhost:5173                                │
└────────────────────────┬────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    REACT FRONTEND (Vite + TypeScript)                   │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │              NAVIGATION HEADER (Always Visible)                   │  │
│  │  [Clinical Data Lake]  [UHID Search] [Research Search]           │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌─────────────────────────┐  ┌────────────────────────────────────┐  │
│  │   SCREEN 1:             │  │   SCREEN 2:                        │  │
│  │   UHID SEARCH           │  │   RESEARCH SEARCH                  │  │
│  │                         │  │                                    │  │
│  │  • Patient lookup       │  │  • Free-text queries              │  │
│  │  • UHID-based          │  │  • Multi-parameter search         │  │
│  │  • Test name search    │  │  • Metrics dashboard              │  │
│  │  • Results display     │  │  • Statistical analysis           │  │
│  │                         │  │  • Trend analysis                 │  │
│  │  Components:            │  │  • Demographics                   │  │
│  │  - UHIDSearch.tsx      │  │  • CSV export                     │  │
│  │                         │  │                                    │  │
│  │                         │  │  Components:                       │  │
│  │                         │  │  - ResearchSearchPage.tsx         │  │
│  │                         │  │  - QueryInput.tsx                 │  │
│  │                         │  │  - AggregationSummary.tsx         │  │
│  │                         │  │  - ResearchResultsTable.tsx       │  │
│  │                         │  │  - TrendAnalysis.tsx              │  │
│  │                         │  │  - PopulationInsights.tsx         │  │
│  └─────────────────────────┘  └────────────────────────────────────┘  │
└──────────┬──────────────────────────────────────┬────────────────────────┘
           │                                      │
           │ HTTP Requests                        │ HTTP Requests
           │                                      │
           ▼                                      ▼
┌─────────────────────────────┐    ┌──────────────────────────────────┐
│   UHID SEARCH API           │    │   RESEARCH SEARCH API            │
│   Port: 5001                │    │   Port: 5002                     │
│                             │    │                                  │
│  Endpoints:                 │    │  Endpoints:                      │
│  • /api/uhid/search        │    │  • /api/research/search          │
│  • /api/test/search        │    │  • /api/research/autocomplete    │
│  • /health                  │    │  • /api/research/aggregations    │
│                             │    │  • /api/research/trends          │
│  File:                      │    │  • /api/research/demographics    │
│  uhid_search_api.py        │    │  • /health                       │
│                             │    │                                  │
│                             │    │  Files:                          │
│                             │    │  research_api_server.py          │
│                             │    │  research_search_api.py          │
└──────────┬──────────────────┘    └──────────┬───────────────────────┘
           │                                  │
           │ Elasticsearch Queries            │ Elasticsearch Queries
           │                                  │
           └──────────────┬───────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────────────────┐
        │      ELASTICSEARCH CLUSTER                  │
        │      https://172.17.88.216:9200            │
        │                                             │
        │  ┌────────────────────────────────────┐    │
        │  │  HIS Lab Index                     │    │
        │  │  Name: his_lab_v2                  │    │
        │  │  UHID Format: 8-digit alphanumeric │    │
        │  │  (e.g., AIGG20771532)              │    │
        │  └────────────────────────────────────┘    │
        │                                             │
        │  ┌────────────────────────────────────┐    │
        │  │  Apex Lab Index                    │    │
        │  │  Name: apex_lab_results_v1         │    │
        │  │  UHID Format: 10-digit numeric     │    │
        │  │  (e.g., 1000129015)                │    │
        │  └────────────────────────────────────┘    │
        │                                             │
        │  ┌────────────────────────────────────┐    │
        │  │  Patient Mapping Index             │    │
        │  │  Name: patient_mapping_apex_his    │    │
        │  │  Maps HIS UHIDs ↔ Apex UHIDs       │    │
        │  └────────────────────────────────────┘    │
        └─────────────────────────────────────────────┘
```

## 🔄 Data Flow Examples

### Example 1: UHID Search Flow
```
User enters UHID → Frontend → UHID API (Port 5001)
                                   ↓
                    Check patient_mapping_apex_his index
                                   ↓
                    Query both his_lab_v2 and apex_lab_results_v1
                                   ↓
                    Merge results → Return to Frontend → Display
```

### Example 2: Research Search Flow
```
User enters "Hemoglobin < 5" → Frontend → Research API (Port 5002)
                                               ↓
                                Parse query conditions
                                               ↓
                        Parallel queries to HIS and Apex
                                               ↓
                            Filter by numeric criteria
                                               ↓
                        Calculate aggregations & stats
                                               ↓
                          Return results → Frontend
                                               ↓
                    Display metrics cards + results table
```

## 🎨 UI Components Hierarchy

```
App.tsx
└── AppRouter
    ├── NavigationHeader (shared across all pages)
    │
    ├── Route: /uhid-search
    │   └── UHIDSearch
    │       ├── Search Form
    │       ├── Mode Toggle (UHID / Test Name)
    │       ├── Results Display
    │       └── Patient Demographics
    │
    └── Route: /research-search
        └── ResearchSearchPage
            ├── Page Header
            ├── QueryInput (with autocomplete)
            ├── StructuredFilters (collapsible)
            ├── Search Button + Export
            ├── Metrics Dashboard
            │   ├── Database Card (blue)
            │   ├── Response Time Card (purple)
            │   └── Test Analysis Card (emerald)
            ├── AggregationSummary
            │   └── Statistical Indicators
            └── Tabbed Results
                ├── ResearchResultsTable
                ├── TrendAnalysis
                └── PopulationInsights
```

## 📁 File Structure

```
DataLake_ElasticSearch/
├── backend/
│   ├── uhid_search_api.py          # UHID Search API server
│   ├── research_api_server.py      # Research Search API server
│   ├── research_search_api.py      # Research Search logic
│   └── es_client.py                # Elasticsearch wrapper
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── NavigationHeader.tsx    # ✨ NEW - Navigation bar
│   │   ├── pages/
│   │   │   ├── UHIDSearch/
│   │   │   │   └── UHIDSearch.tsx      # ✅ UPDATED - Added navigation
│   │   │   └── ResearchSearch/
│   │   │       ├── ResearchSearchPage.tsx  # ✨ ENHANCED - Full implementation
│   │   │       └── components/
│   │   │           ├── QueryInput.tsx
│   │   │           ├── StructuredFilters.tsx
│   │   │           ├── AggregationSummary.tsx
│   │   │           ├── ResearchResultsTable.tsx
│   │   │           ├── TrendAnalysis.tsx
│   │   │           └── PopulationInsights.tsx
│   │   ├── api/
│   │   │   └── research.ts             # API client functions
│   │   └── routes/
│   │       └── AppRouter.tsx           # ✅ UPDATED - Added research route
│   └── package.json
│
├── START_ALL_SERVICES.bat              # ✨ NEW - One-click startup
├── start_uhid_api.bat                  # ✨ NEW - Individual startup
├── start_frontend.bat                  # ✨ NEW - Individual startup
│
├── INTEGRATED_UI_STARTUP_GUIDE.md      # ✨ NEW - Complete guide
├── BUILD_SUMMARY.md                    # ✨ NEW - Implementation summary
└── QUICK_START_CARD.txt                # ✨ NEW - Quick reference
```

## 🎯 Key Features Implemented

### Navigation & Integration
✅ Unified navigation header across both screens
✅ Seamless tab-based switching (UHID ↔ Research)
✅ Persistent branding and layout
✅ No page reload, smooth routing

### UHID Search (Screen 1)
✅ Existing functionality preserved
✅ Integrated navigation header
✅ Light theme consistency

### Research Search (Screen 2)
✅ Free-text natural language queries
✅ Multi-parameter search support
✅ Numeric operators: <, >, <=, >=, =, between
✅ Metrics dashboard (3 colorful cards)
✅ Real-time response time tracking
✅ Statistical analysis (min/max/avg/median)
✅ Trend analysis over time
✅ Demographics breakdown
✅ Sortable results table
✅ CSV export functionality
✅ Tabbed interface (Results/Trends/Demographics)

### Design & UI
✅ Light color theme (as requested)
✅ Gradient backgrounds and cards
✅ Professional clinical dashboard style
✅ Layout inspired by reference image
✅ Colorful metric cards (blue, purple, emerald)
✅ Clean, modern, responsive

### Backend Integration
✅ Dual API architecture (UHID + Research)
✅ Parallel Elasticsearch queries
✅ HIS + Apex data merging
✅ Patient mapping support
✅ Robust error handling
✅ Health check endpoints

### Developer Experience
✅ One-click startup script
✅ Individual service scripts
✅ Comprehensive documentation
✅ Quick reference card
✅ TypeScript types throughout
✅ No compilation errors

## 🚀 Startup Instructions

### Method 1: All-in-One (Recommended)
```bash
Double-click: START_ALL_SERVICES.bat
```

### Method 2: Individual Services
```bash
Terminal 1: start_uhid_api.bat
Terminal 2: start_research_api.bat (already exists)
Terminal 3: start_frontend.bat
```

### Method 3: Manual
```bash
# Terminal 1 - UHID API
.venv\Scripts\activate
python backend\uhid_search_api.py

# Terminal 2 - Research API
.venv\Scripts\activate
python backend\research_api_server.py

# Terminal 3 - Frontend
cd frontend
npm run dev
```

## ✅ Completion Status

**All Requirements Met:**
- ✅ Two distinct but integrated screens
- ✅ UHID Search (existing, untouched functionality)
- ✅ Research Search (new, fully implemented)
- ✅ Navigation between screens
- ✅ Free-text multi-parameter search
- ✅ Data from both HIS and Apex Elasticsearch indices
- ✅ No dummy data (all real-time from ES)
- ✅ Light color theme
- ✅ Layout matching reference image
- ✅ Metrics dashboard
- ✅ Statistical analysis
- ✅ Clean, modern UI
- ✅ Complete documentation
- ✅ Ready for production use

**Status: 🎉 COMPLETE AND PRODUCTION READY**
