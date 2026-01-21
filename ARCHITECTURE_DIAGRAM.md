# Lab Results Multi-Level UI - Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         USER ENTRY POINTS                                │
└─────────────────────────────────────────────────────────────────────────┘

         ┌─────────────────┐                    ┌─────────────────┐
         │  UHID Search    │                    │  Lab Results    │
         │  (Existing)     │                    │  (Standalone)   │
         │                 │                    │                 │
         │  /uhid-search   │                    │  /lab-results   │
         └────────┬────────┘                    └────────┬────────┘
                  │                                      │
                  │ PRESERVED                            │ NEW FLOW
                  │ NO CHANGES                           │
                  ▼                                      ▼

┌─────────────────────────────────────────────────────────────────────────┐
│                          LEVEL 1: TEST CATEGORIES                        │
├─────────────────────────────────────────────────────────────────────────┤
│  Route: /lab-results                                                     │
│  Component: LabResultsLandingPage                                        │
│  API: GET /api/lab-results/tests                                         │
│                                                                          │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐           │
│  │  LFT   │  │  CBP   │  │  RFT   │  │ HbA1c  │  │ Lipid  │           │
│  │Biochem │  │Hematol │  │Biochem │  │Biochem │  │Biochem │           │
│  └───┬────┘  └───┬────┘  └───┬────┘  └───┬────┘  └───┬────┘           │
│      └───────────┴───────────┴───────────┴───────────┘                  │
│                              │ Click Test Card                          │
└──────────────────────────────┼──────────────────────────────────────────┘
                               ▼

┌─────────────────────────────────────────────────────────────────────────┐
│                     LEVEL 2: TEST OVERVIEW (2 CARDS)                     │
├─────────────────────────────────────────────────────────────────────────┤
│  Route: /lab-results/:testCode                                           │
│  Component: TestOverviewPage → TestOverview                              │
│  API: None (navigation only)                                             │
│                                                                          │
│    ┌──────────────────────┐          ┌──────────────────────┐          │
│    │   View Trends        │          │   Test Results       │          │
│    │                      │          │                      │          │
│    │  📈 Longitudinal     │          │  📋 Date-wise        │          │
│    │     Clinical         │          │     Reports          │          │
│    │     Analysis         │          │                      │          │
│    │                      │          │                      │          │
│    │  [Analyze Patterns]  │          │  [Browse Reports]    │          │
│    └──────────┬───────────┘          └──────────┬───────────┘          │
│               │                                  │                      │
└───────────────┼──────────────────────────────────┼──────────────────────┘
                │                                  │
                ▼                                  ▼

┌────────────────────────────┐      ┌────────────────────────────┐
│  LEVEL 3A: TRENDS          │      │  LEVEL 3B: HISTORY         │
├────────────────────────────┤      ├────────────────────────────┤
│  Route:                    │      │  Route:                    │
│   /lab-results/:code/trends│      │   /lab-results/:code/history│
│                            │      │                            │
│  Component:                │      │  Component:                │
│   TrendsDashboardPage      │      │   TestHistoryPage          │
│                            │      │                            │
│  API:                      │      │  API:                      │
│   GET /api/lab-results/    │      │   GET /api/lab-results/    │
│       :testName/data       │      │       :testName/data       │
│                            │      │                            │
│  Shows:                    │      │  Shows:                    │
│  ┌──────────────────────┐  │      │  ┌──────────────────────┐  │
│  │ Hemoglobin           │  │      │  │ 📅 20 January 2025   │  │
│  │ 14.2 g/dL  [NORMAL]  │  │      │  │                      │  │
│  │ ▁▂▃▅▆▇█ (mini graph) │  │      │  ├──────────────────────┤  │
│  ├──────────────────────┤  │      │  │ 📅 5 December 2024   │  │
│  │ WBC Count            │  │      │  │                      │  │
│  │ 7500 cells/mcL       │  │      │  ├──────────────────────┤  │
│  │ ▁▃▅▆▅▃▁ (mini graph) │  │      │  │ 📅 10 October 2024   │  │
│  └──────────────────────┘  │      │  └──────────┬───────────┘  │
│                            │      │             │ Click Date   │
│  ALL DATES AGGREGATED      │      │             ▼              │
└────────────────────────────┘      └────────────────────────────┘
                                                   │
                                                   ▼

                            ┌────────────────────────────┐
                            │  LEVEL 4: TEST DETAIL      │
                            ├────────────────────────────┤
                            │  Route:                    │
                            │   /lab-results/:code/      │
                            │       report/:date         │
                            │                            │
                            │  Component:                │
                            │   TestDetailPage           │
                            │                            │
                            │  API:                      │
                            │   GET /api/lab-results/    │
                            │       :testName/report/:date│
                            │                            │
                            │  Shows:                    │
                            │  ┌──────────────────────┐  │
                            │  │ Hemoglobin           │  │
                            │  │ 14.2 g/dL  [NORMAL]  │  │
                            │  │ Ref: 13.0-17.0       │  │
                            │  ├──────────────────────┤  │
                            │  │ WBC Count            │  │
                            │  │ 7500 cells/mcL       │  │
                            │  │ Ref: 4000-10000      │  │
                            │  └──────────────────────┘  │
                            │                            │
                            │  SINGLE DATE ONLY          │
                            │  NO CROSS-DATE MIXING      │
                            └────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                          BACKEND DATA FLOW                               │
└─────────────────────────────────────────────────────────────────────────┘

                    ┌─────────────────────────┐
                    │  Elasticsearch Cluster  │
                    │                         │
                    │  • his_lab_v2          │
                    │  • apex_lab_results_v1 │
                    └───────────┬─────────────┘
                                │
                                ▼
                    ┌─────────────────────────┐
                    │  lab_results_api.py     │
                    │  (Flask - Port 5002)    │
                    │                         │
                    │  • es_client.py         │
                    │  • Data grouping        │
                    │  • Status determination │
                    └───────────┬─────────────┘
                                │ JSON Response
                                ▼
                    ┌─────────────────────────┐
                    │  labResultsApi          │
                    │  (Axios client)         │
                    └───────────┬─────────────┘
                                │
                                ▼
                    ┌─────────────────────────┐
                    │  useLabResults hooks    │
                    │  (React Query)          │
                    │                         │
                    │  • useTestCategories()  │
                    │  • useTestData()        │
                    │  • useTestReport()      │
                    └───────────┬─────────────┘
                                │
                                ▼
                    ┌─────────────────────────┐
                    │  UI Components          │
                    │  (React + Tailwind)     │
                    └─────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                        KEY PRINCIPLES                                    │
└─────────────────────────────────────────────────────────────────────────┘

✅ UHID Search UNCHANGED - Completely separate route/component/API
✅ Test → Date → Parameters hierarchy strictly enforced
✅ No cross-date mixing in Level 4 (TestDetail)
✅ Generic implementation - works for all test types
✅ Real-time data from Elasticsearch
✅ Breadcrumb navigation at every level
✅ Loading & error states handled

┌─────────────────────────────────────────────────────────────────────────┐
│                     BREADCRUMB NAVIGATION                                │
└─────────────────────────────────────────────────────────────────────────┘

Level 1: Lab Results

Level 2: Lab Results > CBP

Level 3A: Lab Results > CBP > Analytics

Level 3B: Lab Results > CBP > Records

Level 4: Lab Results > CBP > Records > 20 JAN 2025
```
