/**
 * Lab Results Feature Routes
 * 
 * Add these routes to AppRouter.tsx to enable the Lab Results feature:
 * 
 * import {
 *   LabResultsLandingPage,
 *   TestOverviewPage,
 *   TrendsDashboardPage,
 *   TestHistoryPage,
 *   TestDetailPage,
 * } from '@pages/LabResults';
 * 
 * Then add within the <Routes> component:
 * 
 * {/* Lab Results - Multi-level UI Flow *\/}
 * <Route path="/lab-results" element={<LabResultsLandingPage />} />
 * <Route path="/lab-results/:testCode" element={<TestOverviewPage />} />
 * <Route path="/lab-results/:testCode/trends" element={<TrendsDashboardPage />} />
 * <Route path="/lab-results/:testCode/history" element={<TestHistoryPage />} />
 * <Route path="/lab-results/:testCode/report/:reportDate" element={<TestDetailPage />} />
 */

import { Route } from 'react-router-dom';
import {
  LabResultsLandingPage,
  TestOverviewPage,
  TrendsDashboardPage,
  TestHistoryPage,
  TestDetailPage,
} from './index';

export const LabResultsRoutes = () => {
  return (
    <>
      {/* Level 1: Test Category Cards */}
      <Route path="/lab-results" element={<LabResultsLandingPage />} />
      
      {/* Level 2: Test Overview (Two Cards: Trends & History) */}
      <Route path="/lab-results/:testCode" element={<TestOverviewPage />} />
      
      {/* Level 3A: Trends Dashboard */}
      <Route path="/lab-results/:testCode/trends" element={<TrendsDashboardPage />} />
      
      {/* Level 3B: Test History (Date Grouping) */}
      <Route path="/lab-results/:testCode/history" element={<TestHistoryPage />} />
      
      {/* Level 4: Test Detail (Date-Specific Parameters) */}
      <Route path="/lab-results/:testCode/report/:reportDate" element={<TestDetailPage />} />
    </>
  );
};
