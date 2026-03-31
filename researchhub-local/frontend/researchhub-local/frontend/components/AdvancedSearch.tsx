import React, { useState } from 'react';
import { Language, translations } from '../translations';

interface AdvancedSearchProps {
  onSearch: (filters: SearchFilters) => void;
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
}

export interface SearchFilters {
  search?: string;
  tag?: string;
  type?: string;
  dateFrom?: number;
  dateTo?: number;
}

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({ onSearch, lang, isOpen, onClose }) => {
  const [filters, setFilters] = useState<SearchFilters>({});
  const t = translations[lang];

  const handleApply = () => {
    onSearch(filters);
    onClose();
  };

  const handleReset = () => {
    setFilters({});
    onSearch({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100">
            Advanced Search
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
              {t.searchPlaceholder}
            </label>
            <input
              type="text"
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Title, content, or keywords..."
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-slate-200"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
              Tag
            </label>
            <input
              type="text"
              value={filters.tag || ''}
              onChange={(e) => setFilters({ ...filters, tag: e.target.value })}
              placeholder="Filter by tag..."
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-slate-200"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
              {t.category}
            </label>
            <select
              value={filters.type || ''}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-slate-200"
            >
              <option value="">All Types</option>
              <option value="ARTICLE">Articles</option>
              <option value="PAPER">Papers</option>
              <option value="SNIPPET">Snippets</option>
              <option value="LINK">Links</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                From Date
              </label>
              <input
                type="date"
                value={filters.dateFrom ? new Date(filters.dateFrom).toISOString().split('T')[0] : ''}
                onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value ? new Date(e.target.value).getTime() : undefined })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-slate-200"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                To Date
              </label>
              <input
                type="date"
                value={filters.dateTo ? new Date(filters.dateTo).toISOString().split('T')[0] : ''}
                onChange={(e) => setFilters({ ...filters, dateTo: e.target.value ? new Date(e.target.value).getTime() : undefined })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-slate-200"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={handleReset}
            className="flex-1 px-4 py-3 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-slate-100 font-bold rounded-xl transition-all"
          >
            Reset
          </button>
          <button
            onClick={handleApply}
            className="flex-1 px-4 py-3 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-bold rounded-xl transition-all"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
};
