/**
 * LEVEL 1: Test Category Cards
 * Displays available lab test categories (LFT, CBP, RFT, etc.)
 */

import { useNavigate } from 'react-router-dom';
import { TestCategory } from '../types';
import { TestTube2, ChevronRight } from 'lucide-react';

interface TestCategoryCardsProps {
  categories: TestCategory[];
}

export const TestCategoryCards = ({ categories }: TestCategoryCardsProps) => {
  const navigate = useNavigate();

  const getCategoryColor = (category: string): string => {
    const colors: Record<string, string> = {
      BIOCHEMISTRY: 'bg-blue-50 border-blue-200',
      HEMATOLOGY: 'bg-purple-50 border-purple-200',
      IMMUNOLOGY: 'bg-green-50 border-green-200',
      MICROBIOLOGY: 'bg-orange-50 border-orange-200',
    };
    return colors[category] || 'bg-gray-50 border-gray-200';
  };

  const getCategoryBadgeColor = (category: string): string => {
    const colors: Record<string, string> = {
      BIOCHEMISTRY: 'text-blue-600',
      HEMATOLOGY: 'text-purple-600',
      IMMUNOLOGY: 'text-green-600',
      MICROBIOLOGY: 'text-orange-600',
    };
    return colors[category] || 'text-gray-600';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {categories.map((test) => (
        <div
          key={test.code}
          onClick={() => navigate(`/lab-results/${test.code.toLowerCase()}`)}
          className={`
            ${getCategoryColor(test.category)}
            border-2 rounded-xl p-6 cursor-pointer
            transition-all duration-200 hover:shadow-lg hover:scale-105
          `}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="bg-blue-500 rounded-lg p-3">
              <TestTube2 className="w-6 h-6 text-white" />
            </div>
            <span className={`text-sm font-medium ${getCategoryBadgeColor(test.category)}`}>
              {test.category}
            </span>
          </div>

          <h3 className="text-xl font-bold text-gray-900 mb-2">{test.code}</h3>
          <p className="text-sm text-gray-600 mb-4">{test.name}</p>

          <div className="flex items-center text-blue-600 text-sm font-medium">
            View Details
            <ChevronRight className="w-4 h-4 ml-1" />
          </div>
        </div>
      ))}
    </div>
  );
};
