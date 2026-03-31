import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { translations, Language } from '../translations';
import { ResearchItem, ResearchType } from '../types';
import { NotificationBell } from '../components/NotificationBell';

interface UserDashboardProps {
  lang: Language;
  isDarkMode: boolean;
  items: ResearchItem[];
  onEditItem: (item: ResearchItem) => void;
  onDeleteItem: (id: string) => void;
  onBack: () => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({ lang, isDarkMode, items, onEditItem, onDeleteItem, onBack }) => {
  const { user } = useAuth();
  const t = translations[lang];
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterType, setFilterType] = useState<ResearchType | 'ALL'>('ALL');
  const [filterTag, setFilterTag] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const typeStats = {
    [ResearchType.ARTICLE]: items.filter(i => i.type === ResearchType.ARTICLE).length,
    [ResearchType.PAPER]: items.filter(i => i.type === ResearchType.PAPER).length,
    [ResearchType.SNIPPET]: items.filter(i => i.type === ResearchType.SNIPPET).length,
    [ResearchType.LINK]: items.filter(i => i.type === ResearchType.LINK).length,
  };

  const allTags = Array.from(new Set(items.flatMap(i => i.tags)));
  
  // Filter items based on search query and advanced filters
  const filteredItems = items.filter(item => {
    // Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = item.title.toLowerCase().includes(query) ||
             item.content.toLowerCase().includes(query) ||
             item.tags.some(tag => tag.toLowerCase().includes(query)) ||
             item.type.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }
    
    // Type filter
    if (filterType !== 'ALL' && item.type !== filterType) return false;
    
    // Tag filter
    if (filterTag !== 'ALL' && !item.tags.includes(filterTag)) return false;
    
    // Date range filter
    if (dateFrom) {
      const fromDate = new Date(dateFrom).getTime();
      if (item.createdAt < fromDate) return false;
    }
    if (dateTo) {
      const toDate = new Date(dateTo).getTime() + 86400000; // Add 1 day
      if (item.createdAt > toDate) return false;
    }
    
    return true;
  });
  
  const recentItems = filteredItems.slice(0, 5);
  
  const clearFilters = () => {
    setFilterType('ALL');
    setFilterTag('ALL');
    setDateFrom('');
    setDateTo('');
    setSearchQuery('');
  };
  
  const hasActiveFilters = filterType !== 'ALL' || filterTag !== 'ALL' || dateFrom !== '' || dateTo !== '' || searchQuery !== '';

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString(lang === 'kh' ? 'km-KH' : lang === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleNotificationNavigation = (type: string, relatedId?: string | null) => {
    // For password change notifications, user doesn't need to navigate anywhere
    // They can just read the notification
    if (type === 'password_change_approved' || type === 'password_change_rejected') {
      // The notification itself provides all the info needed
      // User will be auto-logged out if approved (handled by AuthContext)
    }
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-slate-950' : 'bg-slate-50'} ${lang === 'kh' ? 'font-khmer' : ''}`}>
      {/* Header */}
      <header className={`sticky top-0 z-40 ${isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white/80 border-slate-200'} backdrop-blur-md border-b px-4 md:px-8 py-4`}>
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className={`flex items-center gap-2 ${isDarkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'} transition-colors font-semibold`}
          >
            <i className="fa-solid fa-arrow-left"></i>
            {lang === 'kh' ? 'ត្រឡប់ក្រោយ' : lang === 'vi' ? 'Quay lại' : 'Back'}
          </button>
          <h1 className={`text-xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
            {lang === 'kh' ? 'ផ្ទាំងគ្រប់គ្រងប្រឹក្សាធិការ' : lang === 'vi' ? 'Bảng điều khiển của tôi' : 'My Dashboard'}
          </h1>
          <NotificationBell isDarkMode={isDarkMode} lang={lang} onNavigate={handleNotificationNavigation} />
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border p-6 shadow-lg`}>
            <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-2`}>
              {lang === 'kh' ? 'សរុប' : lang === 'vi' ? 'Tổng cộng' : 'Total'}
            </p>
            <p className={`text-3xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              {items.length}
            </p>
          </div>

          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border p-6 shadow-lg`}>
            <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-2`}>
              {lang === 'kh' ? 'អត្ថបទ' : lang === 'vi' ? 'Bài viết' : 'Articles'}
            </p>
            <p className={`text-3xl font-black ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
              {typeStats[ResearchType.ARTICLE]}
            </p>
          </div>

          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border p-6 shadow-lg`}>
            <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-2`}>
              {lang === 'kh' ? 'ឯកសារ' : lang === 'vi' ? 'Bài báo' : 'Papers'}
            </p>
            <p className={`text-3xl font-black ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>
              {typeStats[ResearchType.PAPER]}
            </p>
          </div>

          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border p-6 shadow-lg`}>
            <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-2`}>
              {lang === 'kh' ? 'កូដ' : lang === 'vi' ? 'Code' : 'Snippets'}
            </p>
            <p className={`text-3xl font-black ${isDarkMode ? 'text-green-400' : 'text-green-600'}`}>
              {typeStats[ResearchType.SNIPPET]}
            </p>
          </div>

          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border p-6 shadow-lg`}>
            <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-2`}>
              {lang === 'kh' ? 'តំណភ្ជាប់' : lang === 'vi' ? 'Link' : 'Links'}
            </p>
            <p className={`text-3xl font-black ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
              {typeStats[ResearchType.LINK]}
            </p>
          </div>
        </div>

        {/* Recent Items */}
        <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border shadow-lg overflow-hidden mb-8`}>
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <h2 className={`text-lg font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  {lang === 'kh' ? 'ការងារថ្មីៗ' : lang === 'vi' ? 'Mục gần đây' : 'Recent Items'}
                </h2>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 md:flex-initial">
                    <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={lang === 'kh' ? 'ស្វែងរកចំណងជើង, ស្លាក...' : lang === 'vi' ? 'Tìm tiêu đề, thẻ...' : 'Search title, tags...'}
                      className={`pl-11 pr-4 py-2 w-full md:w-80 ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200'} border rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all`}
                    />
                  </div>
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`px-4 py-2 rounded-xl font-semibold flex items-center gap-2 transition-all ${
                      showFilters 
                        ? 'bg-indigo-600 text-white' 
                        : isDarkMode ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    <i className="fa-solid fa-filter"></i>
                    <span className="hidden sm:inline">{lang === 'kh' ? 'តាមរយៈ' : lang === 'vi' ? 'Lọc' : 'Filters'}</span>
                  </button>
                  {hasActiveFilters && (
                    <button
                      onClick={clearFilters}
                      className="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl hover:bg-red-200 dark:hover:bg-red-900/50 transition-all font-semibold"
                      title={lang === 'kh' ? 'សំអាត' : lang === 'vi' ? 'Xóa bộ lọc' : 'Clear'}
                    >
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                  )}
                </div>
              </div>
              
              {/* Advanced Filters */}
              {showFilters && (
                <div className={`grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl ${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-100'}`}>
                  <div>
                    <label className={`block text-xs font-bold mb-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {lang === 'kh' ? 'ប្រភេទ' : lang === 'vi' ? 'Loại' : 'Type'}
                    </label>
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value as ResearchType | 'ALL')}
                      className={`w-full px-3 py-2 rounded-lg ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200'} border focus:ring-2 focus:ring-indigo-500/20 outline-none`}
                    >
                      <option value="ALL">{lang === 'kh' ? 'ទាំងអស់' : lang === 'vi' ? 'Tất cả' : 'All Types'}</option>
                      <option value={ResearchType.ARTICLE}>{(t as any)[ResearchType.ARTICLE]}</option>
                      <option value={ResearchType.PAPER}>{(t as any)[ResearchType.PAPER]}</option>
                      <option value={ResearchType.SNIPPET}>{(t as any)[ResearchType.SNIPPET]}</option>
                      <option value={ResearchType.LINK}>{(t as any)[ResearchType.LINK]}</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className={`block text-xs font-bold mb-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {lang === 'kh' ? 'ស្លាក' : lang === 'vi' ? 'Thẻ' : 'Tag'}
                    </label>
                    <select
                      value={filterTag}
                      onChange={(e) => setFilterTag(e.target.value)}
                      className={`w-full px-3 py-2 rounded-lg ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200'} border focus:ring-2 focus:ring-indigo-500/20 outline-none`}
                    >
                      <option value="ALL">{lang === 'kh' ? 'ទាំងអស់' : lang === 'vi' ? 'Tất cả' : 'All Tags'}</option>
                      {allTags.map(tag => (
                        <option key={tag} value={tag}>#{tag}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className={`block text-xs font-bold mb-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {lang === 'kh' ? 'ពីថ្ងៃ' : lang === 'vi' ? 'Từ ngày' : 'From Date'}
                    </label>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className={`w-full px-3 py-2 rounded-lg ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200'} border focus:ring-2 focus:ring-indigo-500/20 outline-none`}
                    />
                  </div>
                  
                  <div>
                    <label className={`block text-xs font-bold mb-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {lang === 'kh' ? 'ដល់ថ្ងៃ' : lang === 'vi' ? 'Đến ngày' : 'To Date'}
                    </label>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className={`w-full px-3 py-2 rounded-lg ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200'} border focus:ring-2 focus:ring-indigo-500/20 outline-none`}
                    />
                  </div>
                </div>
              )}
              
              {/* Filter Summary */}
              {hasActiveFilters && (
                <div className="flex flex-wrap gap-2">
                  {searchQuery && (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-indigo-900/30 text-indigo-400' : 'bg-indigo-100 text-indigo-700'}`}>
                      {lang === 'kh' ? 'ស្វែងរក' : lang === 'vi' ? 'Tìm kiếm' : 'Search'}: "{searchQuery}"
                    </span>
                  )}
                  {filterType !== 'ALL' && (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                      {(t as any)[filterType]}
                    </span>
                  )}
                  {filterTag !== 'ALL' && (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-green-900/30 text-green-400' : 'bg-green-100 text-green-700'}`}>
                      #{filterTag}
                    </span>
                  )}
                  {dateFrom && (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                      {lang === 'kh' ? 'ពី' : lang === 'vi' ? 'Từ' : 'From'}: {dateFrom}
                    </span>
                  )}
                  {dateTo && (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-orange-900/30 text-orange-400' : 'bg-orange-100 text-orange-700'}`}>
                      {lang === 'kh' ? 'ដល់' : lang === 'vi' ? 'Đến' : 'To'}: {dateTo}
                    </span>
                  )}
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-700'}`}>
                    {filteredItems.length} {lang === 'kh' ? 'លទ្ធផល' : lang === 'vi' ? 'kết quả' : 'results'}
                  </span>
                </div>
              )}
            </div>
          </div>
          {recentItems.length === 0 ? (
            <div className="p-12 text-center">
              <i className="fa-solid fa-search text-4xl text-slate-400 mb-4 block"></i>
              <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600'} font-semibold`}>
                {searchQuery 
                  ? (lang === 'kh' ? 'រកមិនឃើញលទ្ធផល' : lang === 'vi' ? 'Không tìm thấy kết quả' : 'No results found')
                  : (lang === 'kh' ? 'គ្មានលទ្ធផល' : lang === 'vi' ? 'Không có mục nào' : 'No items yet')
                }
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={`${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                  <tr>
                    <th className={`px-6 py-4 text-left text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                      {lang === 'kh' ? 'ចំណងជើង' : lang === 'vi' ? 'Tiêu đề' : 'Title'}
                    </th>
                    <th className={`px-6 py-4 text-left text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                      {lang === 'kh' ? 'ប្រភេទ' : lang === 'vi' ? 'Loại' : 'Type'}
                    </th>
                    <th className={`px-6 py-4 text-left text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                      {lang === 'kh' ? 'កាលបរិច្ឆេទ' : lang === 'vi' ? 'Ngày' : 'Date'}
                    </th>
                    <th className={`px-6 py-4 text-right text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                      {lang === 'kh' ? 'សកម្មភាព' : lang === 'vi' ? 'Hành động' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {recentItems.map(item => (
                    <tr key={item.id} className={`${isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'} transition-colors`}>
                      <td className="px-6 py-4">
                        <p className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                          {item.title}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                          item.type === ResearchType.ARTICLE ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                          item.type === ResearchType.PAPER ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                          item.type === ResearchType.SNIPPET ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                          'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                        }`}>
                          {(t as any)[item.type]}
                        </span>
                      </td>
                      <td className={`px-6 py-4 text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onEditItem(item)}
                            className="px-3 py-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors font-semibold text-xs"
                            title="Edit"
                          >
                            <i className="fa-solid fa-pencil"></i>
                          </button>
                          <button
                            onClick={() => setShowDeleteConfirm(item.id)}
                            className="px-3 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors font-semibold text-xs"
                            title="Delete"
                          >
                            <i className="fa-solid fa-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Tags Section */}
        {allTags.length > 0 && (
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border shadow-lg p-6`}>
            <h3 className={`text-lg font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} mb-4`}>
              {lang === 'kh' ? 'ស្លាក' : lang === 'vi' ? 'Thẻ' : 'Tags'}
            </h3>
            <div className="flex flex-wrap gap-2">
              {allTags.map(tag => {
                const count = items.filter(i => i.tags.includes(tag)).length;
                return (
                  <div key={tag} className={`px-4 py-2 rounded-full text-sm font-bold ${isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
                    #{tag} <span className={`ml-1 ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>({count})</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border shadow-2xl max-w-md w-full p-6`}>
            <h3 className={`text-xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} mb-4`}>
              {lang === 'kh' ? 'លុបមាត់' : lang === 'vi' ? 'Xác nhận xóa' : 'Delete Item?'}
            </h3>
            <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-6`}>
              {lang === 'kh' ? 'តើអ្នកប្រាកដថាចង់លុបវត្ថុនេះ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។' : lang === 'vi' ? 'Bạn có chắc chắn muốn xóa mục này không? Hành động này không thể hoàn tác.' : 'Are you sure you want to delete this item? This action cannot be undone.'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  onDeleteItem(showDeleteConfirm);
                  setShowDeleteConfirm(null);
                }}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-xl transition-all"
              >
                {lang === 'kh' ? 'លុប' : lang === 'vi' ? 'Xóa' : 'Delete'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className={`flex-1 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-200 hover:bg-slate-300'} font-bold py-3 px-6 rounded-xl transition-all`}
              >
                {lang === 'kh' ? 'បោះបង់' : lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
