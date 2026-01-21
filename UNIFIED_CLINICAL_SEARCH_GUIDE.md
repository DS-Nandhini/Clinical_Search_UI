# 🔬 Unified Clinical Search - Complete Guide

## 🎯 Philosophy: One Search to Rule Them All

The **Unified Clinical Search** is designed like Google for clinical data. No dropdowns, no module selection, no AND/OR buttons. Just type naturally and get results.

### Core Principles:
✅ **Universal Search Bar** - One input for all clinical data (Lab, MRI, CT, Surgery, etc.)  
✅ **Natural Language** - Type like you talk: "CRP and creatinine" or "hemoglobin > 6"  
✅ **Automatic Intent Detection** - System figures out what you want  
✅ **Additive Filtering** - Add parameters without losing previous ones  
✅ **Dynamic Range Sliders** - Automatically appear for each parameter  
✅ **Extensible Design** - Ready for MRI, CT, Surgery data (coming soon)  

---

## 🚀 Quick Start

### Access
- **Primary URL**: http://localhost:3001/
- **Alternate**: http://localhost:3001/clinical-search

### Try These Searches

**Single Parameter:**
```
creatinine
hemoglobin
CRP
```
→ Shows all records, with range sliders to filter

**With Operators:**
```
hemoglobin > 6
hemoglobin greater than 6
creatinine less 1.5
CRP = 5
```
→ Filters results by condition

**Multiple Parameters:**
```
CRP and creatinine
hemoglobin and platelet
creatinine, urea
```
→ Shows both parameters together per patient

---

## 🔍 Search Syntax

### 1. Single Parameter Search
When you search for just a parameter name:

**Input:**
```
creatinine
```

**What Happens:**
1. ✅ System finds all creatinine records
2. ✅ Calculates min/max from actual data
3. ✅ Shows range slider (e.g., 0.8 - 2.1 mg/dL)
4. ✅ Displays top 100 results
5. ✅ Shows message: "Showing top 100 results. Add filters to narrow down."

### 2. Operator-Based Search
Add conditions using operators (symbols or words):

**Supported Operators:**

| You Type | Interpreted As | Example |
|----------|----------------|---------|
| `>`, `greater`, `grater` | GREATER THAN | `hemoglobin > 12` |
| `<`, `less`, `les` | LESS THAN | `creatinine less 1.5` |
| `=`, `equal`, `eqal` | EQUAL | `CRP = 5` |
| `>=`, `greater or equal`, `gte` | GREATER OR EQUAL | `hemoglobin >= 10` |
| `<=`, `less or equal`, `lte` | LESS OR EQUAL | `creatinine <= 2` |

**Typo Tolerance:**
```
hemoglobin grater 6  ✅ Works!
creatinine les 1.5   ✅ Works!
CRP eqal 5           ✅ Works!
```

### 3. Multi-Parameter Search
Search multiple parameters at once:

**Delimiters Supported:**
- `and` → `CRP and creatinine`
- `,` → `creatinine, urea`
- `;` → `hemoglobin; platelet`

**Example:**
```
CRP and creatinine
```

**Result:**
- Shows patients with BOTH CRP and Creatinine tests
- Each parameter gets its own range slider
- Results grouped by patient and date

### 4. Complex Queries
Combine everything:

```
hemoglobin > 12 and creatinine, platelet
```

**Interpretation:**
- Hemoglobin: > 12 (with slider)
- Creatinine: All values (with slider)
- Platelet: All values (with slider)

---

## 🎚️ Range Sliders: Dynamic & Additive

### Auto-Generated Sliders
When you search a parameter, a slider automatically appears:

**Example:** Search `creatinine`

```
┌─────────────────────────────────────────┐
│ 🔷 Creatinine                      ❌   │
│ 4 records found                         │
│ Range: 0.8 - 2.1 mg/dL                  │
│                                          │
│ Minimum: 0.8 mg/dL                      │
│ ├────────○─────────────────────────┤    │
│                                          │
│ Maximum: 2.1 mg/dL                      │
│ ├──────────────────────────○───────┤    │
└─────────────────────────────────────────┘
```

### Multiple Sliders
Each parameter gets its own slider:

**Search:** `CRP and creatinine`

**UI Shows:**
```
┌─────────────────────────────────────────┐
│ 🔷 CRP                             ❌   │
│ 3 records • Range: 1.2 - 12.8 mg/L     │
│ [Minimum Slider]                        │
│ [Maximum Slider]                        │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ 🔷 Creatinine                      ❌   │
│ 5 records • Range: 0.8 - 2.1 mg/dL     │
│ [Minimum Slider]                        │
│ [Maximum Slider]                        │
└─────────────────────────────────────────┘
```

### Additive Behavior
You can add more parameters without losing previous ones:

**Step 1:** Search `creatinine`
- Slider for creatinine appears
- Adjust range to 1.0 - 1.5

**Step 2:** Add `and urea` to search
- Creatinine slider stays with your 1.0 - 1.5 range ✅
- New slider for urea appears ✅

---

## 📊 Result Limiting

### Top N Protection
When searching without filters (e.g., just `hemoglobin`), you might get thousands of results.

**System Automatically:**
1. ✅ Limits to top 100 results
2. ✅ Shows warning message:
   ```
   ⚠️ Showing top 100 results
   Add operators (>, <, =) or adjust range sliders to narrow down results
   ```

### How to Get All Results
**Option 1:** Add operator
```
hemoglobin > 12
```

**Option 2:** Adjust sliders
- Move min slider to 12.0
- Move max slider to 18.0

**Option 3:** Combine both
```
hemoglobin > 12 and creatinine < 1.5
```

---

## 🧠 How It Works: Search Interpretation

### Parsing Logic

**Input:**
```
CRP and creatinine > 1.5
```

**Step 1: Split by delimiters**
```
["CRP", "creatinine > 1.5"]
```

**Step 2: Parse each segment**
```
Segment 1: "CRP"
  → Parameter: CRP
  → Operator: NONE
  → Value: null

Segment 2: "creatinine > 1.5"
  → Parameter: creatinine
  → Operator: GT (greater than)
  → Value: 1.5
```

**Step 3: Create filters**
```
Filter 1:
  - Parameter: CRP
  - Range: 1.2 - 12.8 mg/L (from data)
  - Slider: 1.2 - 12.8 (adjustable)

Filter 2:
  - Parameter: Creatinine
  - Operator: > 1.5
  - Range: 1.5 - 2.1 mg/dL (filtered by operator)
  - Slider: 1.5 - 2.1 (adjustable)
```

**Step 4: Execute search**
- Find patients with BOTH CRP and Creatinine tests
- Apply operator filter (creatinine > 1.5)
- Apply slider filters
- Group by patient and date

---

## 🎨 UI Features

### Google-Like Search Box
```
┌──────────────────────────────────────────────────────────┐
│ 🔍 Search clinical data...                               │
│    Try: CRP and creatinine  or  hemoglobin > 6          │
└──────────────────────────────────────────────────────────┘
```

### Quick Examples (One-Click)
```
[CRP and creatinine]  [hemoglobin > 6]  [creatinine]
[hemoglobin and platelet]  [creatinine, urea]
[hemoglobin greater than 12]
```

### Active Filters Display
Each active filter shows:
- Parameter name (blue badge)
- Operator (purple badge, if present)
- Value (gray badge, if present)
- Remove button (red X)
- Range sliders (min/max)
- Record count

### Results Table
Grouped by patient and date:
```
┌────────┬──────────────┬────────────┬──────────────────────┐
│ UHID   │ Demographics │ Test Date  │ Parameters           │
├────────┼──────────────┼────────────┼──────────────────────┤
│ U001   │ 45Y Male     │ 2026-01-10 │ CRP: 5.2 mg/L       │
│        │              │            │ Creatinine: 1.2 mg/dL│
└────────┴──────────────┴────────────┴──────────────────────┘
```

### Color Coding
- 🟢 **Green values**: Within normal range
- 🔴 **Red values**: Abnormal (outside normal range)
- 🟠 **Orange badge**: APEX source
- 🔵 **Blue badge**: HIS source

---

## 📈 Sample Data Included

The system includes realistic sample data:

### Lab Parameters (20 records):
- **Hemoglobin** (7 records): 8.2 - 16.8 g/dL
- **Creatinine** (5 records): 0.8 - 2.1 mg/dL
- **CRP** (3 records): 1.2 - 12.8 mg/L
- **Platelet** (3 records): 180,000 - 320,000 /μL
- **Urea** (3 records): 22 - 52 mg/dL

### Future Data Types (Extensible):
- 🔬 **MRI** - Coming soon
- 🔬 **CT Scan** - Coming soon
- 🔬 **Surgery** - Coming soon
- 🔬 **Other Clinical** - Coming soon

---

## 🛠️ Technical Architecture

### Data Model
```typescript
interface ClinicalRecord {
  uhid: string;
  patientAge?: number;
  patientGender?: string;
  dataType: 'LAB' | 'MRI' | 'CT' | 'SURGERY' | 'OTHER';  // Extensible!
  parameterName: string;
  parameterCode: string;
  value: string | number;
  unit?: string;
  normalMin?: number;
  normalMax?: number;
  testDate: string;
  source: string;
}
```

### Filter State
```typescript
interface ParameterFilter {
  id: string;
  parameterName: string;
  operator: 'EQUAL' | 'GT' | 'LT' | 'GTE' | 'LTE' | 'NONE';
  value: number | null;
  rangeMin: number;      // Current range min
  rangeMax: number;      // Current range max
  sliderMin: number;     // User-adjusted min
  sliderMax: number;     // User-adjusted max
  dataMin: number;       // Data-derived min
  dataMax: number;       // Data-derived max
}
```

### Search Flow
```
User types → Parse query → Detect parameters →
Calculate ranges → Create filters → Apply sliders →
Group by patient → Limit to top N → Display results
```

---

## 🎯 Real-World Use Cases

### Case 1: Find Kidney Disease Patients
```
Search: creatinine > 1.3 and urea > 40
```
**Result:** Patients with elevated kidney function markers

### Case 2: Anemia Screening
```
Search: hemoglobin < 10
```
**Result:** Patients with low hemoglobin (potential anemia)

### Case 3: Inflammation Check
```
Search: CRP and creatinine
```
**Result:** Patients with both inflammation and kidney function tests

### Case 4: General Lab Review
```
Search: hemoglobin
Adjust slider: 12 - 14
```
**Result:** Patients with borderline hemoglobin levels

---

## ⚙️ Advanced Features

### 1. Fuzzy Parameter Matching
```
Search: "hb"     → Finds "Hemoglobin"
Search: "creat"  → Finds "Creatinine"
Search: "plt"    → Finds "Platelet"
```

### 2. Case Insensitive
```
"HEMOGLOBIN" = "hemoglobin" = "Hemoglobin" ✅
```

### 3. Typo Tolerance
```
"grater than" → "> "  ✅
"eqal"        → "="   ✅
"les"         → "<"   ✅
```

### 4. Multiple Delimiters
```
"CRP and creatinine"    ✅
"CRP, creatinine"       ✅
"CRP; creatinine"       ✅
```

### 5. Slider Persistence
When adding parameters, previous slider positions are maintained.

---

## 🚀 Future Enhancements

### Phase 2: Additional Data Types
- ✅ Lab data (Current)
- 🔜 MRI reports
- 🔜 CT scans
- 🔜 Surgery records
- 🔜 Radiology findings

### Phase 3: Advanced Features
- Autocomplete suggestions
- Recent searches
- Saved queries
- Export results (CSV/Excel)
- Date range filters
- Advanced analytics
- Chart visualizations

### Phase 4: AI Integration
- Natural language understanding
- Query suggestions
- Anomaly detection
- Predictive insights

---

## 📞 Quick Reference

### Access Points
- **Main**: http://localhost:3001/
- **Direct**: http://localhost:3001/clinical-search

### Search Patterns
| Pattern | Example | Result |
|---------|---------|--------|
| Parameter only | `creatinine` | All records + slider |
| With operator | `hemoglobin > 12` | Filtered records |
| Multi-parameter | `CRP and creatinine` | Both parameters |
| Complex | `hemoglobin > 12 and creatinine < 1.5` | Multiple filters |

### Operators
| Symbol | Text | Typo-Tolerant |
|--------|------|---------------|
| `>` | greater, grater | Yes |
| `<` | less, les | Yes |
| `=` | equal, eqal | Yes |
| `>=` | greater or equal, gte | Yes |
| `<=` | less or equal, lte | Yes |

---

## 💡 Pro Tips

1. **Start Simple**: Type just a parameter name first
2. **Use Examples**: Click quick example buttons to learn
3. **Watch Filters**: Active filters box shows your current selections
4. **Adjust Live**: Move sliders to see results update instantly
5. **Combine Freely**: Mix operators and sliders for precise filtering
6. **No Limits**: Add as many parameters as you need

---

**Built with ❤️ for effortless clinical data exploration**

*One search bar. Infinite possibilities.*
