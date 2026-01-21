# UI Features Guide

## Search Interface

### 1. Search Mode Toggle

```
┌─────────────────────────────────────────────────────────┐
│  Lab Results Search                                     │
│  Search by UHID or Test Name to find lab results       │
├─────────────────────────────────────────────────────────┤
│  [UHID Search]  [Test Name Search]  ← Toggle Tabs      │
└─────────────────────────────────────────────────────────┘
```

### 2. UHID Search Mode

```
┌─────────────────────────────────────────────────────────┐
│  [Enter UHID (e.g., AIGG20771532 or 1000129015)]       │
│                                          [Search]       │
└─────────────────────────────────────────────────────────┘
```

**Validation:**
- ✅ Alphanumeric (HIS): AIGG20771532
- ✅ 10-digit numeric (Apex): 1000129015
- ❌ Less than 4 characters
- ❌ Invalid format

### 3. Test Name Search Mode

```
┌─────────────────────────────────────────────────────────┐
│  [Enter test or parameter name (e.g., Hemoglobin, CBC)]│
│                                          [Search]       │
└─────────────────────────────────────────────────────────┘
```

**Validation:**
- ✅ Minimum 2 characters
- ✅ Supports fuzzy matching
- ❌ Empty input

## UHID Search Results Display

### Patient Details Section

```
┌─────────────────────────────────────────────────────────┐
│  Patient Details                                        │
├─────────────────────────┬───────────────────────────────┤
│  HIS UHID:              │  Apex UHID:                   │
│  AIGG20771532           │  1000129015                   │
├─────────────────────────┴───────────────────────────────┤
│  Searched: APEX UHID 1000129015 | Mapping: ✓ Found    │
└─────────────────────────────────────────────────────────┘
```

### HIS Results Section

```
┌─────────────────────────────────────────────────────────┐
│  🔵 HIS  Lab Results (25)                               │
├─────────────────────────────────────────────────────────┤
│  Date/Time   Patient   Test   Parameter   Result  ...   │
├─────────────────────────────────────────────────────────┤
│  2023-05-15  John Doe  CBC    Hemoglobin  14.5    ...   │
│  2023-05-15  John Doe  CBC    WBC Count   7500    ...   │
│  ...                                                     │
└─────────────────────────────────────────────────────────┘
                    Blue Header (#3498db)
```

### Apex Results Section

```
┌─────────────────────────────────────────────────────────┐
│  🟠 APEX  Lab Results (42)                              │
├─────────────────────────────────────────────────────────┤
│  Date/Time   Patient   Test   Parameter   Result  ...   │
├─────────────────────────────────────────────────────────┤
│  2024-01-10  John Doe  LFT    SGPT        32      ...   │
│  2024-01-10  John Doe  LFT    SGOT        28      ...   │
│  ...                                                     │
└─────────────────────────────────────────────────────────┘
                   Orange Header (#e67e22)
```

## Test Name Search Results Display

### Summary Section

```
┌─────────────────────────────────────────────────────────┐
│  Test Search Results                                    │
├───────────────┬───────────────┬─────────────────────────┤
│  Search Query │  Total Results│  Distribution           │
│  Hemoglobin   │  150          │  HIS: 85 | Apex: 65     │
└───────────────┴───────────────┴─────────────────────────┘
```

### Combined Results Table

```
┌────────────────────────────────────────────────────────────────────────┐
│  Lab Results (150)                                                     │
├────────────────────────────────────────────────────────────────────────┤
│  Source  UHID       Date/Time  Patient  Test  Parameter  Result  ...  │
├────────────────────────────────────────────────────────────────────────┤
│  🔵 HIS  AIGG207... 2023-05-15 John Doe CBC   Hemoglobin 14.5    ...  │
│  🟠 APEX 10001290.. 2024-01-10 John Doe CBC   Hemoglobin 13.8    ...  │
│  🔵 HIS  AIGG208... 2023-06-20 Jane Doe CBC   Hemoglobin 12.5    ...  │
│  🟠 APEX 10001291.. 2024-02-15 Jane Doe CBC   Hemoglobin 12.2    ...  │
│  ...                                                                   │
└────────────────────────────────────────────────────────────────────────┘
              Source badges indicate HIS (Blue) or APEX (Orange)
```

## Table Columns Detail

### All Results Tables Include:

1. **Date/Time**: Result date and time (formatted: "Jan 15, 2023, 10:30 AM")
2. **Patient**: Name, age, and sex
3. **Test**: Item/test name (e.g., "Complete Blood Count")
4. **Parameter**: Parameter name (e.g., "Hemoglobin")
5. **Result**: Actual test result value
6. **Unit**: Unit of measurement (e.g., "g/dL", "cells/cumm")
7. **Reference**: Reference range (e.g., "13-17")
8. **Normal**: Normal/Abnormal indicator with color coding
   - 🟢 Normal (Green background)
   - 🔴 Abnormal (Red background)

## Color Coding System

### Source Indicators
- 🔵 **HIS**: Blue (#3498db)
- 🟠 **APEX**: Orange (#e67e22)

### Status Indicators
- 🟢 **Normal**: Green (#d4edda) background with dark green text
- 🔴 **Abnormal**: Red (#f8d7da) background with dark red text

### UI Elements
- **Active Tab**: Blue (#3498db) background with white text
- **Inactive Tab**: Light gray (#f0f0f0) background
- **Search Button**: Blue (#3498db) when active, gray (#ccc) when disabled
- **Loading State**: Gray button with "Searching..." text

## Interactive Features

### Input Validation
- Real-time validation as you type
- Red border on invalid input
- Error message below input field
- Search button disabled when validation fails

### Loading States
- "Searching..." button text during search
- Button disabled during loading
- Input field disabled during search

### Error Handling
- Red error banner for API errors
- Clear error messages
- Retry by clicking Search again

### Empty Results
- Gray box with message: "No results found"
- Appears when search returns zero results
- Prompts user to try different search terms

## Responsive Design

The UI is fully responsive and works on:
- ✅ Desktop browsers (1920px+)
- ✅ Laptop screens (1366px+)
- ✅ Tablet devices (768px+)
- ✅ Large monitors (2560px+)

Tables scroll horizontally on smaller screens to maintain readability.

## Accessibility Features

- Clear, readable fonts (16px for inputs)
- High contrast colors for text
- Distinct visual states (active/inactive/disabled)
- Descriptive error messages
- Logical tab order for keyboard navigation

---

**Note**: All styling is inline CSS, making it easy to customize colors, fonts, and layout as needed.
