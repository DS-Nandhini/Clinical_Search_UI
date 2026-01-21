/**
 * Main Lab Results Landing Page (Level 1)
 * Shows all available test categories
 */

import { TestCategoryCards } from './components/TestCategoryCards';
import { useTestCategories } from './hooks/useLabResults';

export const LabResultsLandingPage = () => {
  const { data: categories = [], isLoading, error } = useTestCategories();

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Lab Results</h1>
          <p className="text-gray-600 text-lg">Loading test categories...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Lab Results</h1>
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            Error loading test categories. Please try again.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Lab Results</h1>
        <p className="text-gray-600 text-lg">
          Select a test category to view results and trends ({categories.length} tests available)
        </p>
      </div>

      <TestCategoryCards categories={categories} />
    </div>
  );
};
