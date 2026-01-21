import { useState, useEffect, useRef } from 'react';
import { Search, Beaker, TrendingUp } from 'lucide-react';
import { getParameters } from '../../../api/research';

interface ParameterSearchProps {
    onBrowse: (parameter: string, operator?: string, value?: string) => void;
    loading?: boolean;
}

/**
 * Parameter Search Component
 * 
 * Supports two modes:
 * 1. BROWSE MODE: Parameter only → Show all results for that parameter
 * 2. FILTER MODE: Parameter + Operator + Value → Apply filtering
 * 
 * Operator normalization handles:
 * - Symbols: >, <, =, >=, <=
 * - Text: "greater than", "less than", "equal to"
 * - Misspellings: "grater then", "les then"
 */
export default function ParameterSearch({ onBrowse, loading }: ParameterSearchProps) {
    const [parameters, setParameters] = useState<string[]>([]);
    const [selectedParameter, setSelectedParameter] = useState('');
    const [parameterInput, setParameterInput] = useState('');
    const [operatorInput, setOperatorInput] = useState('');
    const [valueInput, setValueInput] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [filteredParams, setFilteredParams] = useState<string[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);
    const suggestionsRef = useRef<HTMLDivElement>(null);

    // Load parameters on mount
    useEffect(() => {
        loadParameters();
    }, []);

    const loadParameters = async () => {
        try {
            const response = await getParameters();
            setParameters(response.parameters);
        } catch (error) {
            console.error('Failed to load parameters:', error);
        }
    };

    // Filter parameters based on input
    useEffect(() => {
        if (parameterInput.length >= 1) {
            const filtered = parameters.filter(p =>
                p.toLowerCase().includes(parameterInput.toLowerCase())
            ).slice(0, 20); // Limit to 20 suggestions
            setFilteredParams(filtered);
            setShowSuggestions(filtered.length > 0);
        } else {
            setFilteredParams([]);
            setShowSuggestions(false);
        }
    }, [parameterInput, parameters]);

    const handleParameterSelect = (param: string) => {
        setSelectedParameter(param);
        setParameterInput(param);
        setShowSuggestions(false);
    };

    const handleSearch = () => {
        if (!selectedParameter && !parameterInput) {
            alert('Please select a parameter');
            return;
        }

        const param = selectedParameter || parameterInput;
        
        // Determine mode based on inputs
        if (!operatorInput.trim() && !valueInput.trim()) {
            // BROWSE MODE: No operator, no value
            onBrowse(param);
        } else {
            // FILTER MODE: Has operator and/or value
            onBrowse(param, operatorInput.trim() || undefined, valueInput.trim() || undefined);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };

    // Close suggestions when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                suggestionsRef.current &&
                !suggestionsRef.current.contains(event.target as Node) &&
                inputRef.current &&
                !inputRef.current.contains(event.target as Node)
            ) {
                setShowSuggestions(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center gap-2 mb-2">
                <Beaker className="w-5 h-5 text-indigo-600" />
                <h3 className="text-lg font-semibold text-slate-800">Parameter-Based Search</h3>
            </div>

            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border-2 border-indigo-200 rounded-lg p-4 mb-4">
                <p className="text-sm text-slate-700 leading-relaxed">
                    <strong className="text-indigo-900">💡 Browse Mode:</strong> Select a parameter only (no operator/value) to see <strong>all latest results</strong> for that parameter, sorted by date.
                </p>
                <p className="text-sm text-slate-700 leading-relaxed mt-2">
                    <strong className="text-indigo-900">🔍 Filter Mode:</strong> Add an operator and value to filter results (e.g., "&gt; 10" or "greater than 10").
                </p>
            </div>

            {/* Parameter Input with Autocomplete */}
            <div className="relative">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                    Parameter Name
                </label>
                <div className="relative">
                    <input
                        ref={inputRef}
                        type="text"
                        value={parameterInput}
                        onChange={(e) => {
                            setParameterInput(e.target.value);
                            setSelectedParameter('');
                        }}
                        onKeyPress={handleKeyPress}
                        onFocus={() => filteredParams.length > 0 && setShowSuggestions(true)}
                        placeholder="Type to search parameters (e.g., HbA1c, Hemoglobin, TSH)"
                        className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        disabled={loading}
                    />

                    {/* Autocomplete Dropdown */}
                    {showSuggestions && filteredParams.length > 0 && (
                        <div
                            ref={suggestionsRef}
                            className="absolute z-50 w-full mt-2 bg-white border-2 border-slate-200 rounded-lg shadow-xl max-h-64 overflow-y-auto"
                        >
                            <div className="p-2 bg-slate-50 border-b border-slate-200 sticky top-0">
                                <p className="text-xs font-medium text-slate-600">
                                    {filteredParams.length} parameters found
                                </p>
                            </div>

                            {filteredParams.map((param, index) => (
                                <button
                                    key={param}
                                    onClick={() => handleParameterSelect(param)}
                                    className="w-full text-left px-4 py-2.5 hover:bg-indigo-50 transition-colors border-b border-slate-100 last:border-b-0"
                                >
                                    <div className="flex items-center gap-2">
                                        <Beaker className="w-4 h-4 text-slate-400" />
                                        <span className="text-slate-800 font-medium">{param}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {selectedParameter && (
                    <div className="mt-2 flex items-center gap-2 text-sm text-emerald-700">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                        <span>Selected: <strong>{selectedParameter}</strong></span>
                    </div>
                )}
            </div>

            {/* Operator and Value (Optional for Browse Mode) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        Operator <span className="text-slate-500 font-normal">(optional)</span>
                    </label>
                    <input
                        type="text"
                        value={operatorInput}
                        onChange={(e) => setOperatorInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="e.g., >, <, =, greater than, less than"
                        className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        disabled={loading}
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        Value <span className="text-slate-500 font-normal">(optional)</span>
                    </label>
                    <input
                        type="text"
                        value={valueInput}
                        onChange={(e) => setValueInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="e.g., 10, 5.5, 200"
                        className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        disabled={loading}
                    />
                </div>
            </div>

            {/* Search Button */}
            <div className="flex items-center gap-3">
                <button
                    onClick={handleSearch}
                    disabled={loading || (!selectedParameter && !parameterInput)}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                    {loading ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Searching...
                        </>
                    ) : (
                        <>
                            <Search className="w-5 h-5" />
                            {operatorInput || valueInput ? 'Search with Filter' : 'Browse All Results'}
                        </>
                    )}
                </button>

                {(selectedParameter || parameterInput || operatorInput || valueInput) && (
                    <button
                        onClick={() => {
                            setSelectedParameter('');
                            setParameterInput('');
                            setOperatorInput('');
                            setValueInput('');
                        }}
                        className="px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 transition-colors font-medium"
                    >
                        Clear
                    </button>
                )}
            </div>

            {/* Quick Examples */}
            <div className="border-t border-slate-200 pt-4">
                <p className="text-xs text-slate-500 font-medium mb-2">Quick Examples:</p>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => {
                            setParameterInput('HbA1c');
                            setSelectedParameter('HbA1c');
                            setOperatorInput('');
                            setValueInput('');
                        }}
                        className="text-xs px-3 py-1.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full hover:bg-emerald-200 transition-colors font-medium"
                    >
                        Browse: HbA1c
                    </button>
                    <button
                        onClick={() => {
                            setParameterInput('Hemoglobin');
                            setSelectedParameter('Hemoglobin');
                            setOperatorInput('<');
                            setValueInput('5');
                        }}
                        className="text-xs px-3 py-1.5 bg-indigo-100 text-indigo-800 border border-indigo-300 rounded-full hover:bg-indigo-200 transition-colors font-medium"
                    >
                        Filter: Hemoglobin &lt; 5
                    </button>
                    <button
                        onClick={() => {
                            setParameterInput('Creatinine');
                            setSelectedParameter('Creatinine');
                            setOperatorInput('greater than');
                            setValueInput('2');
                        }}
                        className="text-xs px-3 py-1.5 bg-purple-100 text-purple-800 border border-purple-300 rounded-full hover:bg-purple-200 transition-colors font-medium"
                    >
                        Filter: Creatinine &gt; 2 (text)
                    </button>
                </div>
            </div>
        </div>
    );
}
