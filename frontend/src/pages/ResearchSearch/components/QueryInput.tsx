import { useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { getAutocomplete } from '../../../api/research';

interface QueryInputProps {
    value: string;
    onChange: (value: string) => void;
    onSearch: () => void;
    loading?: boolean;
}

export default function QueryInput({ value, onChange, onSearch, loading }: QueryInputProps) {
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const inputRef = useRef<HTMLInputElement>(null);
    const suggestionsRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fetchSuggestions = async () => {
            if (value.length >= 2) {
                // Extract test name from query (if it's a natural language query)
                const testNameMatch = value.match(/^([a-zA-Z0-9\s]+?)(?:\s+(?:less|greater|equal|between|<|>|=))/i);
                const searchTerm = testNameMatch ? testNameMatch[1].trim() : value;

                if (searchTerm.length >= 2) {
                    const results = await getAutocomplete(searchTerm);
                    setSuggestions(results);
                    setShowSuggestions(results.length > 0);
                }
            } else {
                setSuggestions([]);
                setShowSuggestions(false);
            }
        };

        const debounce = setTimeout(fetchSuggestions, 300);
        return () => clearTimeout(debounce);
    }, [value]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
                handleSuggestionClick(suggestions[selectedIndex]);
            } else {
                onSearch();
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex((prev) => Math.max(prev - 1, -1));
        } else if (e.key === 'Escape') {
            setShowSuggestions(false);
            setSelectedIndex(-1);
        }
    };

    const handleSuggestionClick = (suggestion: string) => {
        // If there's already an operator in the query, replace just the test name
        const hasOperator = value.match(/\s+(less|greater|equal|between|<|>|=)/i);
        if (hasOperator) {
            const parts = value.split(/\s+(less|greater|equal|between|<|>|=)/i);
            onChange(`${suggestion} ${parts.slice(1).join(' ')}`);
        } else {
            onChange(suggestion);
        }
        setShowSuggestions(false);
        setSelectedIndex(-1);
        inputRef.current?.focus();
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
        <div className="relative">
            <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <Search className="w-5 h-5" />
                </div>

                <input
                    ref={inputRef}
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                    placeholder='Try: "Hemoglobin less than 5" or "Creatinine greater than 2"'
                    className="w-full pl-12 pr-4 py-4 text-lg border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    disabled={loading}
                />

                {/* Autocomplete Suggestions */}
                {showSuggestions && suggestions.length > 0 && (
                    <div
                        ref={suggestionsRef}
                        className="absolute z-50 w-full mt-2 bg-white border-2 border-slate-200 rounded-lg shadow-xl max-h-80 overflow-y-auto"
                    >
                        <div className="p-2 bg-slate-50 border-b border-slate-200">
                            <p className="text-xs font-medium text-slate-600 px-2">
                                Suggestions
                            </p>
                        </div>

                        {suggestions.map((suggestion, index) => (
                            <button
                                key={suggestion}
                                onClick={() => handleSuggestionClick(suggestion)}
                                className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors border-b border-slate-100 last:border-b-0 ${index === selectedIndex ? 'bg-indigo-100' : ''
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    <Search className="w-4 h-4 text-slate-400" />
                                    <span className="text-slate-800 font-medium">{suggestion}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Query Examples */}
            <div className="mt-3 flex flex-wrap gap-2">
                <span className="text-xs text-slate-500 font-medium">Quick examples:</span>
                {[
                    'Hemoglobin < 5',
                    'Creatinine > 2',
                    'HbA1c between 6.5 and 9',
                    'Glucose >= 200',
                ].map((example) => (
                    <button
                        key={example}
                        onClick={() => onChange(example)}
                        className="text-xs px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full hover:bg-indigo-200 transition-colors font-medium"
                    >
                        {example}
                    </button>
                ))}
            </div>
        </div>
    );
}
