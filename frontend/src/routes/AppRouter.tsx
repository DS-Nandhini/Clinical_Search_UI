import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Dashboard } from '@pages/Dashboard';
import { NotFound } from '@pages/NotFound';
import { UHIDSearch } from '@pages/UHIDSearch';
import { LabCohortSearchPage } from '@pages/LabCohortSearch';
import ResearchSearchPage from '@pages/ResearchSearch/ResearchSearchPage';
import { AdvancedSearchPage } from '@pages/AdvancedSearch';
import ClinicalResearchPage from '@pages/ClinicalResearch/ClinicalResearchPage';
import { LabParameterSearchPage, UnifiedClinicalSearchPage } from '@pages';
import {
  LabResultsLandingPage,
  TestOverviewPage,
  TrendsDashboardPage,
  TestHistoryPage,
  TestDetailPage,
} from '@pages/LabResults';

/**
 * Application Router component
 * Defines all application routes
 */
export const AppRouter = () => {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <Routes>
        {/* Unified Clinical Search - Main Entry Point (Google-like) */}
        <Route path="/" element={<UnifiedClinicalSearchPage />} />
        <Route path="/clinical-search" element={<UnifiedClinicalSearchPage />} />
        
        {/* UHID Lab Search */}
        <Route path="/uhid-search" element={<UHIDSearch />} />
        
        {/* Advanced Search - Natural Language Parameter Search */}
        <Route path="/advanced-search" element={<AdvancedSearchPage />} />
        
        {/* Lab Parameter Search - Google-style Search with Range Filtering */}
        <Route path="/lab-parameter-search" element={<LabParameterSearchPage />} />
        
        {/* Lab Cohort Search - Test-driven Search & Visualization */}
        <Route path="/lab-cohort-search" element={<LabCohortSearchPage />} />
        
        {/* Research Search - Analytics & Free Text Search */}
        <Route path="/research-search" element={<ResearchSearchPage />} />
        
        {/* Clinical Research - Multi-parameter Cohort Search */}
        <Route path="/clinical-research" element={<ClinicalResearchPage />} />
        
        {/* Lab Results - Multi-level UI Flow */}
        <Route path="/lab-results" element={<LabResultsLandingPage />} />
        <Route path="/lab-results/:testCode" element={<TestOverviewPage />} />
        <Route path="/lab-results/:testCode/trends" element={<TrendsDashboardPage />} />
        <Route path="/lab-results/:testCode/history" element={<TestHistoryPage />} />
        <Route path="/lab-results/:testCode/report/:reportDate" element={<TestDetailPage />} />
        
        {/* Dashboard (legacy) */}
        <Route path="/dashboard" element={<Dashboard />} />

        {/* 404 Not Found */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;
