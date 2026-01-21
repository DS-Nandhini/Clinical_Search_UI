# Lab Parameter Search - Google-Style Interface Guide

## 🎯 Overview

A powerful, Google-style search interface for lab parameters with intelligent operator parsing and dynamic range filtering. Built with React + Vite for optimal performance.

## 🚀 Quick Start

1. **Access the Feature**
   - Navigate to: `http://localhost:3001/lab-parameter-search`
   - Or use the navigation menu

2. **Try Sample Searches**
   ```
   hemoglobin
   creatinine > 1.5
   cholesterol less 200
   hba1c equal 7
   glucose
   ```

## 🔍 Search Capabilities

### 1. Simple Parameter Search
When you type only a parameter name (no operators), the system:
- Returns ALL records for that parameter
- Sorts results by value in DESCENDING order (highest first)

**Examples:**
- `hemoglobin` → Shows all Hemoglobin results, highest values first
- `creatinine` → Shows all Creatinine results
- `chol` → Fuzzy matches "Cholesterol"

### 2. Operator-Based Filtering

The system supports both **symbols** and **text operators** with fuzzy matching:

| User Input | Interpreted As | Example Query |
|------------|----------------|---------------|
| `=`, `==`, `equal`, `equals`, `eqal` | EQUAL | `hba1c equal 7` |
| `>`, `greater`, `grater` | GREATER THAN | `hemoglobin > 13` |
| `<`, `less`, `les` | LESS THAN | `cholesterol less 200` |
| `>=`, `greater or equal`, `gte` | GREATER OR EQUAL | `creat >= 1.5` |
| `<=`, `less or equal`, `lte` | LESS OR EQUAL | `glucose <= 100` |

**Fuzzy Matching Examples:**
- `grater than` → Recognized as `>`
- `eqal` → Recognized as `=`
- `les` → Recognized as `<`

### 3. Search Parsing

Input: `"hemoglobin > 13"`

Parsed to:
```json
{
  "param": "hemoglobin",
  "operator": "GT",
  "value": 13
}
```

Filter Logic:
```javascript
record.paramName == "Hemoglobin" AND record.value > 13
```

## 🎚️ Dynamic Range Slider

### Automatic Range Detection
When a parameter is selected, the system:
1. Calculates min and max values from all matching records
2. Displays a dual-range slider
3. Updates results in real-time as you adjust the range

**Example:**
- Search: `hemoglobin`
- System finds: values from 9.8 to 16.8
- Slider displays: `[9.8 ----------|---------- 16.8]`
- You adjust: `[12.0 ----------|---------- 15.0]`
- Results update: Only shows Hemoglobin values between 12.0 and 15.0

### Slider Features
- **Min Value Slider**: Set lower bound
- **Max Value Slider**: Set upper bound
- **Live Updates**: Results refresh instantly
- **Visual Feedback**: Current range displayed in blue badge

## 📊 Data Model

Each lab parameter record contains:
```javascript
{
  "paramCode": "HB",           // Short code
  "paramName": "Hemoglobin",   // Full parameter name
  "value": 12.5,               // Actual measured value
  "unit": "g/dL",              // Unit of measurement
  "minRange": 8,               // Normal range minimum
  "maxRange": 18,              // Normal range maximum
  "lastUpdated": "2026-01-10", // Test date
  "uhid": "U001",              // Patient ID
  "patientAge": 45,            // Patient age
  "patientGender": "Male"      // Patient gender
}
```

## 🎨 UI Features

### Google-Style Search Box
- **Large, centered search input**
- **Real-time suggestions** (coming soon)
- **Quick example buttons** for common searches
- **Visual feedback** showing parsed query

### Results Display
- **Color-coded values**: 
  - 🟢 Green: Values within normal range
  - 🔴 Red: Abnormal values (outside normal range)
- **Sortable table** with comprehensive information
- **Patient demographics** included
- **Source indicators** (APEX, HIS, etc.)

### Smart Features
- **Fuzzy parameter matching**: "hb" finds "Hemoglobin"
- **Typo tolerance**: Handles common spelling mistakes
- **Auto-sorting**: Results always sorted by value (highest first)
- **Empty state guidance**: Helpful messages when no results found

## 🔄 Search Execution Flow

```
1. User types in search box
   ↓
2. System parses input:
   - Extract parameter name
   - Detect operator (if present)
   - Extract value (if operator present)
   ↓
3. Filter dataset:
   - Match parameter name (fuzzy)
   - Apply operator condition (if present)
   - Apply range slider values
   ↓
4. Sort results:
   - Descending by value
   ↓
5. Render results:
   - Display in table
   - Highlight abnormal values
   - Show patient demographics
```

## 🧩 State Management

The component manages:
```javascript
searchText       // Raw user input
parsedQuery      // { param, operator, value }
rangeMin         // Current slider minimum
rangeMax         // Current slider maximum
sliderMin        // User-adjusted minimum
sliderMax        // User-adjusted maximum
filteredResults  // Final results array
```

## 📋 Sample Data Included

The page comes with sample data for:
- **Hemoglobin** (HB) - 5 records
- **Creatinine** (CREAT) - 4 records
- **Cholesterol** (CHOL) - 4 records
- **HbA1c** (HBA1C) - 4 records
- **Glucose** (GLU) - 3 records

## 🎯 Use Cases

### Clinical Research
```
Find all patients with high HbA1c:
  → hba1c > 7
  → Results: 2 patients with values 7.2% and 8.5%
```

### Quality Checks
```
Find abnormal creatinine levels:
  → creatinine
  → Use slider to isolate values outside normal range
```

### Cohort Building
```
Find diabetic patients:
  → hba1c greater 6.5
  → Export results for further analysis
```

## 🔧 Technical Implementation

### Technologies Used
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation

### Key Features
- **In-memory search** - No backend required for demo
- **Regex-based parsing** - Intelligent query interpretation
- **Fuzzy matching** - Parameter name suggestions
- **Real-time filtering** - Instant results
- **Responsive design** - Works on all screen sizes

### Performance
- **Fast rendering**: Uses React memo and useMemo
- **Efficient filtering**: O(n) complexity
- **Optimized re-renders**: Only updates when necessary

## 🚀 Future Enhancements

1. **Autocomplete**: Real-time parameter suggestions
2. **Backend Integration**: Connect to Elasticsearch
3. **Advanced Filters**: Date ranges, patient demographics
4. **Export Options**: CSV, Excel, PDF
5. **Saved Searches**: Bookmark common queries
6. **Chart Visualization**: Value distribution graphs
7. **Multi-parameter**: Combined queries (AND/OR logic)

## 🎓 Quick Tips

1. **Start Simple**: Try typing just a parameter name first
2. **Use Examples**: Click the quick example buttons to learn syntax
3. **Watch the Parser**: The blue box shows how your query was interpreted
4. **Adjust Ranges**: Use sliders to fine-tune results
5. **Check Colors**: Red values indicate abnormal results

## 📱 Access Points

- **Direct URL**: `http://localhost:3001/lab-parameter-search`
- **From Clinical Research**: Add navigation link (future)
- **From UHID Search**: Add quick access button (future)

## 🆘 Troubleshooting

**No results?**
- Check spelling of parameter name
- Try shorter search (e.g., "hb" instead of "hemoglobin")
- Adjust operator value

**Slider not showing?**
- Make sure you've typed a valid parameter name first
- Check that matching records exist

**Parser not detecting operator?**
- Add spaces: `hemoglobin > 13` not `hemoglobin>13`
- Check operator spelling

## 📞 Support

For issues or questions:
1. Check this guide first
2. Review console for errors
3. Try the quick examples
4. Clear browser cache if necessary

---

**Built with ❤️ for efficient clinical data exploration**
