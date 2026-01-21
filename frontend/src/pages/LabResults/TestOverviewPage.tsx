/**
 * Test Overview Page (Level 2)
 * Orchestrates the display of the overview for a specific test
 */

import { TestOverview } from './components/TestOverview';
import { useParams } from 'react-router-dom';

export const TestOverviewPage = () => {
  const { testCode } = useParams<{ testCode: string }>();
  
  // Map test codes to full names
  const testNames: Record<string, string> = {
    lft: 'Liver Function Test',
    cbp: 'Complete Blood Picture',
    rft: 'Renal Function Test',
    hba1c: 'Glycated Hemoglobin',
    lipid: 'Lipid Profile',
    tft: 'Thyroid Function Test',
  };

  const testFullName = testNames[testCode?.toLowerCase() || ''] || 'Lab Test';

  return <TestOverview testName={testCode || ''} testFullName={testFullName} />;
};
