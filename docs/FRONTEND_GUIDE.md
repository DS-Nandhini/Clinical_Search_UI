# MediCore EMR - Frontend Implementation Guide

## Overview

This document provides a complete guide to the MediCore EMR Lab Results Search application, built with React, TypeScript, and Tailwind CSS, following the Google AI Studio UI reference.

---

## Features

### ✅ Implemented Features

1. **EMR-Style Sidebar Navigation**
   - Collapsible/expandable sidebar
   - Active section highlighting
   - Navigation items: Lab Results, Patient Demographics, MRI, CT Scan, Other Reports

2. **Global UHID Search**
   - Primary search bar at the top
   - Real-time search with clear button
   - Auto-populates patient demographics

3. **Patient Header Section**
   - Patient demographics display
   - Age, gender, episode type
   - Last visit date
   - Contact information placeholder

4. **Advanced Search Filters**
   - Multiple filter options:
     - Patient Name
     - Test Name
     - Parameter Name
     - Normal Status (Normal/High/Low)
     - Date Range
     - Test ID
     - Parameter ID

5. **Lab Results Table**
   - Sortable columns
   - Color-coded status badges (Normal/High/Low)
   - Detailed test information
   - Reference ranges
   - Export to CSV functionality

6. **Summary Statistics**
   - Count of Normal results
   - Count of High results
   - Count of Low results

---

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button/
│   │   │   ├── Card/
│   │   │   ├── Input/
│   │   │   └── LabResultsTable.tsx     # Lab results table component
│   │   └── layout/
│   │       ├── Header.tsx
│   │       ├── Footer.tsx
│   │       ├── MainLayout.tsx
│   │       ├── Sidebar.tsx             # EMR sidebar navigation
│   │       └── PatientHeader.tsx       # Patient demographics
│   ├── pages/
│   │   ├── Dashboard/
│   │   │   └── Dashboard.tsx           # Main lab results page
│   │   ├── Home/
│   │   ├── Login/
│   │   └── NotFound/
│   ├── api/
│   │   ├── client.ts                   # Axios configuration
│   │   └── endpoints/
│   │       ├── auth.ts
│   │       └── lab.ts                  # Lab API endpoints
│   ├── types/
│   │   └── api.ts                      # TypeScript interfaces
│   ├── hooks/
│   ├── store/
│   └── utils/
├── public/
├── package.json
└── vite.config.ts
```

---

## Component Documentation

### 1. Sidebar Component

**File**: `src/components/layout/Sidebar.tsx`

**Features**:
- Collapsible navigation
- Active route highlighting
- Icon-based navigation
- Responsive design

**Usage**:
```tsx
import { Sidebar } from '@components/layout';

<Sidebar 
  isCollapsed={collapsed} 
  onToggle={() => setCollapsed(!collapsed)} 
/>
```

**Props**:
- `isCollapsed?: boolean` - Control collapsed state
- `onToggle?: () => void` - Toggle callback

---

### 2. PatientHeader Component

**File**: `src/components/layout/PatientHeader.tsx`

**Features**:
- Patient demographics display
- Avatar placeholder
- Demographics grid (Age/Sex, Episode Type, Last Visit, Contact)
- Active status indicator
- Loading state
- Empty state

**Usage**:
```tsx
import { PatientHeader } from '@components/layout';

<PatientHeader 
  patient={selectedPatient} 
  isLoading={isLoading}
/>
```

**Props**:
- `patient?: LabResult` - Patient data to display
- `isLoading?: boolean` - Loading state

---

### 3. LabResultsTable Component

**File**: `src/components/common/LabResultsTable.tsx`

**Features**:
- Sortable columns (click header to sort)
- Color-coded status badges
- Summary statistics
- Export to CSV
- Loading and empty states
- Responsive table design

**Usage**:
```tsx
import { LabResultsTable } from '@components/common';

<LabResultsTable
  results={results}
  isLoading={isLoading}
  onExport={handleExport}
/>
```

**Props**:
- `results: LabResult[]` - Array of lab results
- `isLoading?: boolean` - Loading state
- `onExport?: () => void` - Export callback

---

### 4. Dashboard Page

**File**: `src/pages/Dashboard/Dashboard.tsx`

**Features**:
- Complete EMR layout
- Global UHID search
- Advanced filter panel
- Patient header integration
- Lab results table integration
- Error handling
- Empty states

---

## API Integration

### Lab API Endpoints

**File**: `src/api/endpoints/lab.ts`

```typescript
// Search lab results
const results = await labApi.search({
  uhid: '1234567',
  date_from: '2025-01-01',
  date_to: '2025-12-31'
});

// Health check
const health = await labApi.healthCheck();
```

### API Client Configuration

**File**: `src/api/client.ts`

- Base URL: `http://localhost:5000`
- Request interceptor for auth tokens
- Response interceptor for error handling
- 30-second timeout

---

## Styling Guide

### Color Scheme

The application uses a professional medical color palette:

**Primary Colors** (Blue - Trust & Medical):
- `primary-50` to `primary-900`
- Main action buttons, active states

**Secondary Colors** (Neutral - Professional):
- `secondary-50` to `secondary-900`
- Text, borders, backgrounds

**Status Colors**:
- **Green** (`green-100`, `green-700`): Normal results
- **Red** (`red-100`, `red-700`): High results
- **Orange** (`orange-100`, `orange-700`): Low results

### Typography

- **Headings**: Font weight 600-700, larger sizes
- **Body**: Font weight 400-500, readable sizes
- **Labels**: Font weight 500, uppercase tracking

### Spacing

- Consistent padding: `p-4`, `p-6`
- Gap spacing: `gap-2`, `gap-4`, `gap-6`
- Margins: `mt-2`, `mt-4`, `mb-4`

---

## Running the Application

### Prerequisites

```bash
Node.js >= 18.x
npm >= 9.x
```

### Installation

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

Visit: `http://localhost:5173`

### Build for Production

```bash
npm run build
npm run preview
```

---

## Environment Configuration

Create `.env.development` and `.env.production`:

```env
# API Configuration
VITE_API_URL=http://localhost:5000

# Application Settings
VITE_APP_NAME=MediCore EMR
VITE_APP_VERSION=1.0.0
```

---

## Key Features Explained

### 1. UHID Search Flow

1. User enters UHID in global search bar
2. Form submits to `/search` API endpoint
3. Results populate the table
4. First result auto-populates patient header
5. User can apply additional filters

### 2. Advanced Filtering

All filters work together:
- Filters are combined with AND logic
- Empty filters are ignored
- Results update in real-time
- Clear button resets all filters

### 3. Status Color Coding

```tsx
'N' (Normal)  → Green badge
'H' (High)    → Red badge
'L' (Low)     → Orange badge
Other         → Gray badge
```

### 4. Data Export

- Exports all current filtered results
- CSV format with headers
- Filename includes current date
- All fields included

---

## Responsive Design

### Breakpoints

- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

### Responsive Features

1. **Sidebar**:
   - Auto-collapses on mobile
   - Icon-only view on smaller screens

2. **Search Filters**:
   - Stack vertically on mobile
   - Grid layout on tablet/desktop

3. **Table**:
   - Horizontal scroll on mobile
   - Full view on desktop

4. **Patient Header**:
   - Stacked layout on mobile
   - Grid layout on larger screens

---

## Testing

### Run Tests

```bash
npm run test
```

### Test Coverage

```bash
npm run test:coverage
```

### Component Tests

Located in `tests/components/`:
- Button.test.tsx
- (Add more as needed)

---

## Performance Optimizations

1. **React Query Caching**:
   - 5-minute stale time
   - 10-minute garbage collection
   - Automatic refetch disabled

2. **Lazy Loading**:
   - Route-based code splitting
   - Component lazy loading

3. **Memoization**:
   - Use `useMemo` for expensive calculations
   - Use `useCallback` for event handlers

---

## Accessibility

### Features

- ✅ Keyboard navigation
- ✅ ARIA labels
- ✅ Focus indicators
- ✅ Semantic HTML
- ✅ Color contrast compliance

### Screen Reader Support

- Descriptive button labels
- Table headers properly marked
- Form labels associated
- Status messages announced

---

## Common Issues & Solutions

### Issue: API Connection Failed

**Solution**:
1. Check backend server is running
2. Verify `VITE_API_URL` in `.env`
3. Check CORS configuration

### Issue: Elasticsearch Not Connected

**Solution**:
1. Check Elasticsearch server status
2. Verify credentials in backend `.env`
3. Check `/health` endpoint

### Issue: No Results Found

**Solution**:
1. Verify data is indexed in Elasticsearch
2. Check filter parameters
3. Try broadening search criteria

---

## Future Enhancements

### Planned Features

- [ ] Real-time data updates
- [ ] Result comparison view
- [ ] Trend graphs for parameters
- [ ] Print-friendly reports
- [ ] Patient history timeline
- [ ] Advanced analytics dashboard
- [ ] Role-based access control
- [ ] Audit logging

---

## Contributing

### Code Style

- Use TypeScript strict mode
- Follow ESLint rules
- Format with Prettier
- Write meaningful commit messages

### Pull Request Process

1. Create feature branch
2. Write tests
3. Update documentation
4. Submit PR with description

---

## Support & Contact

For questions or issues:
- Check API Documentation
- Review component documentation
- Contact development team

---

**Version**: 1.0.0  
**Last Updated**: December 17, 2025  
**Framework**: React 18 + TypeScript + Vite
