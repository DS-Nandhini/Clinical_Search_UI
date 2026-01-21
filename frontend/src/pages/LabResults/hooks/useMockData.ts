/**
 * Mock data hook for development
 * Replace with actual API calls in production
 */

import { LabTestInstance } from '../types';

export const useMockData = (testCode: string) => {
  const testNames: Record<string, string> = {
    lft: 'Liver Function Test',
    cbp: 'Complete Blood Picture',
    rft: 'Renal Function Test',
    hba1c: 'Glycated Hemoglobin',
    lipid: 'Lipid Profile',
    tft: 'Thyroid Function Test',
  };

  const testFullName = testNames[testCode?.toLowerCase()] || 'Lab Test';

  // Mock CBP data
  const mockCBPData: LabTestInstance[] = [
    {
      testName: 'CBP',
      testFullName: 'Complete Blood Picture',
      reportDate: '2025-01-20',
      parameters: [
        { name: 'Hemoglobin', value: 14.2, unit: 'g/dL', referenceRange: '13.0-17.0', status: 'NORMAL', reportDate: '2025-01-20' },
        { name: 'Total WBC Count', value: 7500, unit: 'cells/mcL', referenceRange: '4000-10000', status: 'NORMAL', reportDate: '2025-01-20' },
        { name: 'Platelet Count', value: 250000, unit: '/mcL', referenceRange: '150000-450000', status: 'NORMAL', reportDate: '2025-01-20' },
        { name: 'RBC Count', value: 5.1, unit: 'mill/mcL', referenceRange: '4.5-5.5', status: 'NORMAL', reportDate: '2025-01-20' },
        { name: 'RDW', value: 15.2, unit: '%', referenceRange: '11-14', status: 'HIGH', reportDate: '2025-01-20' },
        { name: 'Neutrophils', value: 65, unit: '%', referenceRange: '40-75', status: 'NORMAL', reportDate: '2025-01-20' },
        { name: 'Eosinophils', value: 8, unit: '%', referenceRange: '1-6', status: 'HIGH', reportDate: '2025-01-20' },
      ],
    },
    {
      testName: 'CBP',
      testFullName: 'Complete Blood Picture',
      reportDate: '2024-12-05',
      parameters: [
        { name: 'Hemoglobin', value: 13.8, unit: 'g/dL', referenceRange: '13.0-17.0', status: 'NORMAL', reportDate: '2024-12-05' },
        { name: 'Total WBC Count', value: 7200, unit: 'cells/mcL', referenceRange: '4000-10000', status: 'NORMAL', reportDate: '2024-12-05' },
        { name: 'Platelet Count', value: 240000, unit: '/mcL', referenceRange: '150000-450000', status: 'NORMAL', reportDate: '2024-12-05' },
        { name: 'RBC Count', value: 5.0, unit: 'mill/mcL', referenceRange: '4.5-5.5', status: 'NORMAL', reportDate: '2024-12-05' },
        { name: 'RDW', value: 14.5, unit: '%', referenceRange: '11-14', status: 'HIGH', reportDate: '2024-12-05' },
        { name: 'Neutrophils', value: 63, unit: '%', referenceRange: '40-75', status: 'NORMAL', reportDate: '2024-12-05' },
        { name: 'Eosinophils', value: 6, unit: '%', referenceRange: '1-6', status: 'NORMAL', reportDate: '2024-12-05' },
      ],
    },
    {
      testName: 'CBP',
      testFullName: 'Complete Blood Picture',
      reportDate: '2024-10-10',
      parameters: [
        { name: 'Hemoglobin', value: 13.5, unit: 'g/dL', referenceRange: '13.0-17.0', status: 'NORMAL', reportDate: '2024-10-10' },
        { name: 'Total WBC Count', value: 6800, unit: 'cells/mcL', referenceRange: '4000-10000', status: 'NORMAL', reportDate: '2024-10-10' },
        { name: 'Platelet Count', value: 230000, unit: '/mcL', referenceRange: '150000-450000', status: 'NORMAL', reportDate: '2024-10-10' },
        { name: 'RBC Count', value: 4.9, unit: 'mill/mcL', referenceRange: '4.5-5.5', status: 'NORMAL', reportDate: '2024-10-10' },
        { name: 'RDW', value: 13.8, unit: '%', referenceRange: '11-14', status: 'NORMAL', reportDate: '2024-10-10' },
        { name: 'Neutrophils', value: 62, unit: '%', referenceRange: '40-75', status: 'NORMAL', reportDate: '2024-10-10' },
        { name: 'Eosinophils', value: 5, unit: '%', referenceRange: '1-6', status: 'NORMAL', reportDate: '2024-10-10' },
      ],
    },
  ];

  // Mock LFT data
  const mockLFTData: LabTestInstance[] = [
    {
      testName: 'LFT',
      testFullName: 'Liver Function Test',
      reportDate: '2025-01-15',
      parameters: [
        { name: 'SGOT/AST', value: 32, unit: 'U/L', referenceRange: '5-40', status: 'NORMAL', reportDate: '2025-01-15' },
        { name: 'SGPT/ALT', value: 38, unit: 'U/L', referenceRange: '7-56', status: 'NORMAL', reportDate: '2025-01-15' },
        { name: 'Total Bilirubin', value: 0.9, unit: 'mg/dL', referenceRange: '0.3-1.2', status: 'NORMAL', reportDate: '2025-01-15' },
        { name: 'Direct Bilirubin', value: 0.3, unit: 'mg/dL', referenceRange: '0-0.4', status: 'NORMAL', reportDate: '2025-01-15' },
        { name: 'Alkaline Phosphatase', value: 95, unit: 'U/L', referenceRange: '30-120', status: 'NORMAL', reportDate: '2025-01-15' },
        { name: 'Total Protein', value: 7.2, unit: 'g/dL', referenceRange: '6.0-8.3', status: 'NORMAL', reportDate: '2025-01-15' },
        { name: 'Albumin', value: 4.5, unit: 'g/dL', referenceRange: '3.5-5.5', status: 'NORMAL', reportDate: '2025-01-15' },
      ],
    },
  ];

  // Return appropriate data based on test code
  const testDataMap: Record<string, LabTestInstance[]> = {
    cbp: mockCBPData,
    lft: mockLFTData,
    // Add more test data as needed
  };

  const testInstances = testDataMap[testCode?.toLowerCase()] || [];

  return {
    testInstances,
    testFullName,
  };
};
