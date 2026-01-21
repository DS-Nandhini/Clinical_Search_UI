/**
 * Transform API lab results into structured test data for multi-level UI
 */

import { LabTestInstance, TestCategory, ParameterStatus } from '../LabResults/types';

interface ApiLabResult {
  uhid: string;
  patient_name?: string;
  age?: string;
  sex?: string;
  item_name?: string;
  parameter_name?: string;
  result?: string;
  unit_name?: string;
  result_datetime?: string;
  reference_range?: string;
  normal?: string;
  _source_index?: string;
  [key: string]: any;
}

/**
 * Group lab results by test name and date
 */
export const groupLabResultsByTestAndDate = (
  hisResults: ApiLabResult[],
  apexResults: ApiLabResult[]
): Record<string, LabTestInstance[]> => {
  const allResults = [...hisResults, ...apexResults];
  const testGroups: Record<string, Record<string, ApiLabResult[]>> = {};

  // Group by test name, then by date
  allResults.forEach((result) => {
    const testName = result.item_name || 'Other Tests';
    // Extract date from datetime - handle both ISO format and space-separated format
    let date = 'Unknown';
    if (result.result_datetime) {
      const dateTimeStr = result.result_datetime.trim();
      // Try to extract date part (YYYY-MM-DD)
      if (dateTimeStr.includes('T')) {
        date = dateTimeStr.split('T')[0];
      } else if (dateTimeStr.includes(' ')) {
        date = dateTimeStr.split(' ')[0];
      } else if (dateTimeStr.match(/^\d{4}-\d{2}-\d{2}/)) {
        date = dateTimeStr.substring(0, 10);
      }
    }

    if (!testGroups[testName]) {
      testGroups[testName] = {};
    }

    if (!testGroups[testName][date]) {
      testGroups[testName][date] = [];
    }

    testGroups[testName][date].push(result);
  });

  // Convert to LabTestInstance format
  const structuredData: Record<string, LabTestInstance[]> = {};

  Object.entries(testGroups).forEach(([testName, dateGroups]) => {
    structuredData[testName] = Object.entries(dateGroups).map(([date, results]) => ({
      testName: testName,
      testFullName: testName,
      reportDate: date,
      parameters: results.map((r) => {
        const resultValue = r.result || '';
        const numericValue = parseFloat(resultValue);
        return {
          name: r.parameter_name || 'Unknown Parameter',
          value: isNaN(numericValue) ? resultValue : numericValue,
          unit: r.unit_name || '',
          referenceRange: r.reference_range || 'N/A',
          status: determineStatus(r.normal),
          reportDate: date,
        };
      }),
    }));
  });

  return structuredData;
};

/**
 * Extract unique test categories from lab results
 */
export const extractTestCategories = (
  hisResults: ApiLabResult[],
  apexResults: ApiLabResult[]
): TestCategory[] => {
  const allResults = [...hisResults, ...apexResults];
  const uniqueTests = new Set<string>();

  allResults.forEach((result) => {
    if (result.item_name) {
      uniqueTests.add(result.item_name);
    }
  });

  return Array.from(uniqueTests).map((testName) => ({
    code: generateTestCode(testName),
    name: testName,
    category: categorizeTest(testName),
  }));
};

/**
 * Determine parameter status from normal flag
 */
const determineStatus = (normalFlag?: string): ParameterStatus => {
  if (!normalFlag || normalFlag === '') return 'NORMAL';
  const flag = normalFlag.toUpperCase().trim();
  if (flag === 'Y' || flag === 'YES' || flag === 'NORMAL') return 'NORMAL';
  if (flag === 'H' || flag === 'HIGH') return 'HIGH';
  if (flag === 'L' || flag === 'LOW') return 'LOW';
  // Default to abnormal if not Y
  return flag === 'N' || flag === 'NO' ? 'HIGH' : 'NORMAL';
};

/**
 * Generate a short code for test name
 */
const generateTestCode = (testName: string): string => {
  // Use the test name as-is, just clean it up
  return testName.toUpperCase().replace(/[^A-Z0-9]/g, '_').substring(0, 20);
};

/**
 * Categorize test based on name
 */
const categorizeTest = (testName: string): string => {
  const lowerName = testName.toLowerCase();

  if (
    lowerName.includes('liver') ||
    lowerName.includes('lft') ||
    lowerName.includes('sgot') ||
    lowerName.includes('sgpt')
  ) {
    return 'BIOCHEMISTRY';
  }

  if (
    lowerName.includes('blood') ||
    lowerName.includes('cbc') ||
    lowerName.includes('hemoglobin') ||
    lowerName.includes('platelet') ||
    lowerName.includes('wbc')
  ) {
    return 'HEMATOLOGY';
  }

  if (
    lowerName.includes('kidney') ||
    lowerName.includes('renal') ||
    lowerName.includes('rft') ||
    lowerName.includes('creatinine') ||
    lowerName.includes('urea')
  ) {
    return 'BIOCHEMISTRY';
  }

  if (lowerName.includes('thyroid') || lowerName.includes('tsh') || lowerName.includes('t3') || lowerName.includes('t4')) {
    return 'BIOCHEMISTRY';
  }

  return 'OTHER';
};
