# Lab Results Feature - Multi-Level UI Flow

## Overview
This is a **completely new implementation** of the Lab Results UI with a structured, multi-level flow. It is separate from the existing UHID search feature and ready for deployment in a separate Git branch.

## Architecture

### Design Principles
1. **Generic & Reusable**: Works for ALL test types (LFT, CBP, RFT, HbA1c, etc.)
2. **Hierarchical Data Model**: Test → Date → Parameters
3. **Clean Separation**: Each level has a specific purpose
4. **No Test-Specific Hardcoding**: Same components work for all tests

## UI Flow Levels

### **Level 1: Test Category Cards**
**File**: `LabResultsLandingPage.tsx`
**Route**: `/lab-results`

Displays all available test categories as cards:
- LFT (Liver Function Test)
- CBP (Complete Blood Picture)
- RFT (Renal Function Test)
- HbA1c, Lipid Profile, TFT, etc.

Each card navigates to the test overview page.

---

### **Level 2: Test Overview**
**File**: `TestOverviewPage.tsx`
**Route**: `/lab-results/:testCode`
**Example**: `/lab-results/cbp`

Shows **EXACTLY TWO CARDS**:
1. **"View Trends"** → Navigates to Trends Dashboard
2. **"Test Results"** → Navigates to Test History

**Important**: NO individual parameters shown at this level.

---

### **Level 3A: Trends Dashboard**
**File**: `TrendsDashboardPage.tsx`
**Route**: `/lab-results/:testCode/trends`
**Example**: `/lab-results/cbp/trends`

Displays parameter trends across ALL available dates:
- Multiple parameter cards (Hemoglobin, WBC Count, Platelets, etc.)
- Each card shows:
  - Latest value
  - Reference range
  - Status badge (NORMAL/HIGH/LOW)
  - Mini trend graph (time-series)
  - Percentage change

**Features**:
- Search/filter parameters
- Read-only (no date selection)
- Generic for all test types

---

### **Level 3B: Test History**
**File**: `TestHistoryPage.tsx`
**Route**: `/lab-results/:testCode/history`
**Example**: `/lab-results/cbp/history`

Displays test instances grouped **ONLY by report date**:
- 20 January 2025
- 5 December 2024
- 10 October 2024

**Rules**:
- ONE card = ONE test date
- NO parameters shown here
- Clicking a date navigates to detail page

---

### **Level 4: Test Detail**
**File**: `TestDetailPage.tsx`
**Route**: `/lab-results/:testCode/report/:reportDate`
**Example**: `/lab-results/cbp/report/2025-01-20`

Shows parameters for the **selected date only**:
- Parameter cards with values, units, status
- Search/filter within parameters
- **Strictly no cross-date mixing**

---

## File Structure

```
frontend/src/pages/LabResults/
├── index.ts                          # Main exports
├── routes.tsx                        # Route configuration
├── types.ts                          # TypeScript types
├── utils.ts                          # Utility functions
├── README.md                         # This file
│
├── hooks/
│   └── useMockData.ts               # Mock data hook (replace with API)
│
├── components/
│   ├── TestCategoryCards.tsx        # Level 1 component
│   ├── TestOverview.tsx             # Level 2 component
│   ├── TrendsDashboard.tsx          # Level 3A component
│   ├── TestHistory.tsx              # Level 3B component
│   └── TestDetail.tsx               # Level 4 component
│
└── Pages/
    ├── LabResultsLandingPage.tsx    # Level 1 page
    ├── TestOverviewPage.tsx         # Level 2 page
    ├── TrendsDashboardPage.tsx      # Level 3A page
    ├── TestHistoryPage.tsx          # Level 3B page
    └── TestDetailPage.tsx           # Level 4 page
```

## Integration Steps

### 1. Add Routes to AppRouter
Edit `frontend/src/routes/AppRouter.tsx`:

```tsx
import {
  LabResultsLandingPage,
  TestOverviewPage,
  TrendsDashboardPage,
  TestHistoryPage,
  TestDetailPage,
} from '@pages/LabResults';

// Inside <Routes>:
<Route path="/lab-results" element={<LabResultsLandingPage />} />
<Route path="/lab-results/:testCode" element={<TestOverviewPage />} />
<Route path="/lab-results/:testCode/trends" element={<TrendsDashboardPage />} />
<Route path="/lab-results/:testCode/history" element={<TestHistoryPage />} />
<Route path="/lab-results/:testCode/report/:reportDate" element={<TestDetailPage />} />
```

### 2. Update Pages Index
Edit `frontend/src/pages/index.ts` to export:

```tsx
export * from './LabResults';
```

### 3. Replace Mock Data with API
Edit `hooks/useMockData.ts` to fetch from your backend API instead of returning mock data.

Example API integration:
```tsx
const { data } = useQuery({
  queryKey: ['labResults', testCode],
  queryFn: () => fetchLabResults(testCode),
});
```

## Data Model

### Core Types
```typescript
LabParameter          // Individual parameter (name, value, unit, status)
LabTestInstance       // Test on specific date with parameters
TestCategory          // Test category info (code, name, category)
ParameterTrend        // Trend data with time-series points
TestHistoryGroup      // Grouped test by date
```

### Hierarchy
```
Test (CBP)
  └── Report Date (2025-01-20)
      └── Parameters
          ├── Hemoglobin: 14.2 g/dL (NORMAL)
          ├── WBC: 7500 cells/mcL (NORMAL)
          └── ...
```

## Features

### ✅ Generic & Reusable
- Same components work for all test types
- No test-specific hardcoding

### ✅ Clean Separation
- Each level has a single, well-defined purpose
- Proper breadcrumb navigation

### ✅ Scalable
- Easy to add new test types
- Extensible for future enhancements

### ✅ User-Friendly
- Intuitive navigation flow
- Search/filter capabilities
- Visual trend indicators

## Testing the Feature

1. Start the backend and frontend servers
2. Navigate to: `http://localhost:3001/lab-results`
3. Test the flow:
   - Click on CBP card
   - Click "Analyze Patterns" to see trends
   - Go back and click "Browse Reports"
   - Click on a date to see detailed parameters

## Next Steps

1. **API Integration**: Replace `useMockData` with real API calls
2. **Authentication**: Add patient context (UHID)
3. **Export Features**: Add PDF/print capabilities
4. **Enhanced Analytics**: Add more trend analysis features
5. **Responsive Design**: Ensure mobile compatibility

## Notes

- This feature is **completely separate** from existing UHID search UI
- Ready for Git branching and independent deployment
- Follows the exact structure from the reference screens
- All components use consistent styling with Tailwind CSS
- Recharts library used for trend visualization

## Author
Created as per requirements on January 17, 2026
