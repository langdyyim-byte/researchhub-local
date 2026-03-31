import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchAllUsers, changeUserPassword, deleteUser, createAdminAccount, AdminUser, fetchPasswordChangeRequests, processPasswordChangeRequest } from '../adminApi';
import { translations, Language } from '../translations';
import { PasswordChangeRequest } from '../types';
import { NotificationBell } from '../components/NotificationBell';

interface AdminDashboardProps {
  lang: Language;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onToggleLang: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ lang, isDarkMode, onToggleDarkMode, onToggleLang }) => {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [createAdminError, setCreateAdminError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [filterRole, setFilterRole] = useState<'ALL' | 'admin' | 'user'>('ALL');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [passwordChangeRequests, setPasswordChangeRequests] = useState<PasswordChangeRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(true);
  
  const t = translations[lang];

  useEffect(() => {
    loadUsers();
    loadPasswordChangeRequests();
  }, []);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const data = await fetchAllUsers();
      setUsers(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPasswordChangeRequests = async () => {
    try {
      setIsLoadingRequests(true);
      const data = await fetchPasswordChangeRequests();
      setPasswordChangeRequests(data);
    } catch (err) {
      console.error('Failed to load password change requests:', err);
    } finally {
      setIsLoadingRequests(false);
    }
  };

  const handleProcessPasswordRequest = async (requestId: string, action: 'approve' | 'reject') => {
    const actionText = action === 'approve' ? 'approve' : 'reject';
    if (!confirm(`Are you sure you want to ${actionText} this password change request?`)) return;

    try {
      const result = await processPasswordChangeRequest(requestId, action);
      alert(`Password change request ${action}ed successfully!`);
      
      // Reload the requests list
      await loadPasswordChangeRequests();
      
      // If approved and the user is currently logged in, they will be logged out by the backend
      // We show a message about this
      if (action === 'approve') {
        alert(`The user will be logged out automatically and must login with their new password.`);
      }
    } catch (err) {
      alert(`Failed to ${actionText} request: ` + (err as Error).message);
    }
  };

  const handleNotificationNavigation = (type: string, relatedId?: string | null) => {
    // For admin, navigate based on notification type
    if (type === 'password_change_request') {
      // Scroll to password change requests section or reload to show them
      loadPasswordChangeRequests();
      // Scroll to the password change requests section
      setTimeout(() => {
        const element = document.querySelector('[data-section="password-requests"]');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  };

  const handleChangePassword = async () => {
    if (!selectedUser || !newPassword) return;

    try {
      await changeUserPassword(selectedUser.id, newPassword);
      alert('Password changed successfully!');
      setShowPasswordModal(false);
      setNewPassword('');
      setSelectedUser(null);
    } catch (err) {
      alert('Failed to change password: ' + (err as Error).message);
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!confirm(`Are you sure you want to delete user: ${email}?`)) return;

    try {
      setErrorMessage(null);
      await deleteUser(userId);
      setUsers(users.filter(u => u.id !== userId));
      alert('User deleted successfully!');
    } catch (err) {
      const message = (err as Error).message;
      setErrorMessage(message);
      alert('Failed to delete user: ' + message);
    }
  };

  const openPasswordModal = (user: AdminUser) => {
    setSelectedUser(user);
    setShowPasswordModal(true);
    setNewPassword('');
  };

  const handleCreateAdmin = async () => {
    if (!newAdminEmail || !newAdminPassword) return;

    try {
      setCreateAdminError(null);
      await createAdminAccount(newAdminEmail, newAdminPassword);
      alert('Admin account created successfully!');
      setShowCreateAdminModal(false);
      setNewAdminEmail('');
      setNewAdminPassword('');
      loadUsers(); // Refresh the user list
    } catch (err) {
      const message = (err as Error).message;
      setCreateAdminError(message);
      alert('Failed to create admin: ' + message);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString(lang === 'kh' ? 'km-KH' : lang === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Filter users based on search query
  const filteredUsers = users.filter(u => {
    // Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = u.email.toLowerCase().includes(query) || 
             u.role.toLowerCase().includes(query) || 
             u.id.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }
    
    // Role filter
    if (filterRole !== 'ALL' && u.role !== filterRole) return false;
    
    // Date range filter
    if (dateFrom) {
      const fromDate = new Date(dateFrom).getTime();
      if (u.createdAt < fromDate) return false;
    }
    if (dateTo) {
      const toDate = new Date(dateTo).getTime() + 86400000; // Add 1 day
      if (u.createdAt > toDate) return false;
    }
    
    return true;
  });

  const clearFilters = () => {
    setFilterRole('ALL');
    setDateFrom('');
    setDateTo('');
    setSearchQuery('');
  };

  const hasActiveFilters = filterRole !== 'ALL' || dateFrom !== '' || dateTo !== '' || searchQuery !== '';

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-slate-950' : 'bg-slate-50'} ${lang === 'kh' ? 'font-khmer' : ''}`}>
      {/* Header */}
      <header className={`sticky top-0 z-40 ${isDarkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200'} backdrop-blur-md border-b px-3 md:px-6 lg:px-8 py-2.5 md:py-4`}>
        {/* Mobile: Two Row Layout */}
        <div className="flex md:hidden flex-col gap-2">
          {/* Row 1: Logo + Title + Logout */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="bg-indigo-600 w-8 h-8 rounded-lg flex items-center justify-center shadow-lg flex-shrink-0">
                <i className="fa-solid fa-user-shield text-white text-xs"></i>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className={`text-sm font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} truncate`}>
                  {lang === 'kh' ? 'ផ្ទាំងគ្រប់គ្រង' : lang === 'vi' ? 'Bảng điều khiển' : 'Admin Dashboard'}
                </h1>
                <p className={`text-[10px] ${isDarkMode ? 'text-slate-500' : 'text-slate-600'} truncate`}>
                  {user?.email}
                </p>
              </div>
            </div>
            <button
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-1.5 px-2.5 rounded-lg transition-all flex items-center flex-shrink-0"
            >
              <i className="fa-solid fa-sign-out-alt text-xs"></i>
            </button>
          </div>
          
          {/* Row 2: Controls */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <NotificationBell isDarkMode={isDarkMode} lang={lang} onNavigate={handleNotificationNavigation} />
              <button onClick={onToggleDarkMode} className={`w-8 h-8 rounded-lg ${isDarkMode ? 'bg-slate-800 text-indigo-400' : 'bg-slate-100 text-slate-500'} flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all`}>
                <i className={`fa-solid ${isDarkMode ? 'fa-sun' : 'fa-moon'} text-xs`}></i>
              </button>
            </div>
            <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200/50 dark:border-slate-700">
              <button onClick={() => onToggleLang()} className={`px-2.5 py-1 rounded-md text-[10px] font-black ${lang === 'en' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400'}`}>EN</button>
              <button onClick={() => onToggleLang()} className={`px-2.5 py-1 rounded-md text-[10px] font-black ${lang === 'kh' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400'}`}>KH</button>
              <button onClick={() => onToggleLang()} className={`px-2.5 py-1 rounded-md text-[10px] font-black ${lang === 'vi' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400'}`}>VI</button>
            </div>
          </div>
        </div>

        {/* Desktop: Single Row Layout */}
        <div className="hidden md:flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="bg-indigo-600 w-10 h-10 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <i className="fa-solid fa-user-shield text-white text-base"></i>
            </div>
            <div className="min-w-0 flex-1">
              <h1 className={`text-xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} truncate`}>
                {lang === 'kh' ? 'ផ្ទាំងគ្រប់គ្រង' : lang === 'vi' ? 'Bảng điều khiển quản trị' : 'Admin Dashboard'}
              </h1>
              <p className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-600'} truncate`}>
                {user?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <NotificationBell isDarkMode={isDarkMode} lang={lang} onNavigate={handleNotificationNavigation} />
            <button onClick={onToggleDarkMode} className={`w-10 h-10 rounded-xl ${isDarkMode ? 'bg-slate-800 text-indigo-400' : 'bg-slate-100 text-slate-500'} flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all border border-transparent dark:border-slate-800`}>
              <i className={`fa-solid ${isDarkMode ? 'fa-sun' : 'fa-moon'}`}></i>
            </button>
            <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-0.5 border border-slate-200/50 dark:border-slate-700">
              <button onClick={() => onToggleLang()} className={`px-4 py-1.5 rounded-lg text-xs font-black ${lang === 'en' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400'}`}>EN</button>
              <button onClick={() => onToggleLang()} className={`px-4 py-1.5 rounded-lg text-xs font-black ${lang === 'kh' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400'}`}>KH</button>
              <button onClick={() => onToggleLang()} className={`px-4 py-1.5 rounded-lg text-xs font-black ${lang === 'vi' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400'}`}>VI</button>
            </div>
            <button
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-xl transition-all flex items-center gap-2"
            >
              <i className="fa-solid fa-sign-out-alt text-sm"></i>
              <span className="text-sm">{lang === 'kh' ? 'ចាកចេញ' : lang === 'vi' ? 'Đăng xuất' : 'Logout'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        {/* Error Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-4">
            <i className="fa-solid fa-circle-exclamation text-red-600 dark:text-red-400 mt-1 flex-shrink-0"></i>
            <div className="flex-1">
              <p className="font-semibold text-red-700 dark:text-red-300">{errorMessage}</p>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 flex-shrink-0"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="mb-6 flex justify-end">
          <button
            onClick={() => setShowCreateAdminModal(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 md:px-6 py-2.5 md:py-3 rounded-xl flex items-center gap-2 shadow-lg transition-all text-sm md:text-base"
          >
            <i className="fa-solid fa-user-plus"></i>
            <span className="hidden sm:inline">{lang === 'kh' ? 'បង្កើតគណនីអ្នកគ្រប់គ្រង' : lang === 'vi' ? 'Tạo tài khoản quản trị' : 'Create Admin Account'}</span>
            <span className="sm:hidden">{lang === 'kh' ? 'បង្កើត' : lang === 'vi' ? 'Tạo' : 'Create'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border p-6 shadow-lg`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-1`}>
                  {lang === 'kh' ? 'សរុបអ្នកប្រើប្រាស់' : lang === 'vi' ? 'Tổng người dùng' : 'Total Users'}
                </p>
                <p className={`text-3xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  {users.length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                <i className="fa-solid fa-users text-2xl text-indigo-600"></i>
              </div>
            </div>
          </div>

          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border p-6 shadow-lg`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-1`}>
                  {lang === 'kh' ? 'អ្នកគ្រប់គ្រង' : lang === 'vi' ? 'Quản trị viên' : 'Admins'}
                </p>
                <p className={`text-3xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  {users.filter(u => u.role === 'admin').length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <i className="fa-solid fa-user-shield text-2xl text-purple-600"></i>
              </div>
            </div>
          </div>

          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border p-6 shadow-lg`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-1`}>
                  {lang === 'kh' ? 'អ្នកប្រើប្រាស់ធម្មតា' : lang === 'vi' ? 'Người dùng thường' : 'Regular Users'}
                </p>
                <p className={`text-3xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  {users.filter(u => u.role === 'user').length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <i className="fa-solid fa-user text-2xl text-green-600"></i>
              </div>
            </div>
          </div>
        </div>

        {/* Password Change Requests Section */}
        {passwordChangeRequests.filter(r => r.status === 'pending').length > 0 && (
          <div 
            data-section="password-requests"
            className={`mb-8 ${isDarkMode ? 'bg-amber-900/20 border-amber-800' : 'bg-amber-50 border-amber-200'} rounded-2xl border p-6`}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center">
                <i className="fa-solid fa-clock text-white"></i>
              </div>
              <div>
                <h3 className={`text-lg font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  {lang === 'kh' ? 'សំណើផ្លាស់ប្តូរពាក្យសម្ងាត់' : lang === 'vi' ? 'Yêu cầu đổi mật khẩu' : 'Password Change Requests'}
                </h3>
                <p className={`text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                  {passwordChangeRequests.filter(r => r.status === 'pending').length} {lang === 'kh' ? 'សំណើកំពុងរង់ចាំ' : lang === 'vi' ? 'yêu cầu đang chờ' : 'pending requests'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {passwordChangeRequests
                .filter(r => r.status === 'pending')
                .map((request) => (
                  <div
                    key={request.id}
                    className={`${isDarkMode ? 'bg-slate-900/50 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-4 flex items-center justify-between`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold text-white">
                          {request.userEmail?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                          {request.userEmail}
                        </p>
                        <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          {lang === 'kh' ? 'ស្នើនៅ' : lang === 'vi' ? 'Yêu cầu lúc' : 'Requested on'} {formatDate(request.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleProcessPasswordRequest(request.id, 'approve')}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold text-sm transition-colors flex items-center gap-2"
                      >
                        <i className="fa-solid fa-check"></i>
                        {lang === 'kh' ? 'អនុម័ត' : lang === 'vi' ? 'Chấp nhận' : 'Approve'}
                      </button>
                      <button
                        onClick={() => handleProcessPasswordRequest(request.id, 'reject')}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold text-sm transition-colors flex items-center gap-2"
                      >
                        <i className="fa-solid fa-times"></i>
                        {lang === 'kh' ? 'បដិសេធ' : lang === 'vi' ? 'Từ chối' : 'Reject'}
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Users Table */}
        <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border shadow-lg overflow-hidden`}>
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <h2 className={`text-lg font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  {lang === 'kh' ? 'គ្រប់គ្រងអ្នកប្រើប្រាស់' : lang === 'vi' ? 'Quản lý người dùng' : 'User Management'}
                </h2>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-xs font-bold px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors"
                  >
                    {t.clearFilters}
                  </button>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-none order-2 sm:order-1">
                  <i className="fa-solid fa-search absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={lang === 'kh' ? 'ស្វែងរកអ៊ីមែល ឬតួនាទី...' : lang === 'vi' ? 'Tìm email hoặc vai trò...' : 'Search email or role...'}
                    className={`pl-9 md:pl-11 pr-3 md:pr-4 py-2 text-sm w-full sm:w-64 md:w-80 ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 placeholder:text-slate-400'} border rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all`}
                  />
                </div>
                <button
                  onClick={() => setShowAdvancedFilter(!showAdvancedFilter)}
                  className="px-4 py-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors font-semibold text-sm flex items-center justify-center gap-2 order-1 sm:order-2"
                >
                  <i className="fa-solid fa-sliders"></i>
                  <span className="sm:inline">{lang === 'kh' ? 'ម៉ាស៊ីនតម្រង់ទិន្នន័យ' : lang === 'vi' ? 'Bộ lọc' : 'Filters'}</span>
                </button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="p-12 text-center">
              <i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-600 mb-4"></i>
              <p className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Loading users...</p>
            </div>
          ) : error ? (
            <div className="p-12 text-center">
              <p className="text-red-500 font-semibold">{error}</p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="block md:hidden divide-y divide-slate-200 dark:divide-slate-800">
                {filteredUsers.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <i className="fa-solid fa-search text-4xl text-slate-400 mb-4 block"></i>
                    <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600'} font-semibold`}>
                      {lang === 'kh' ? 'រកមិនឃើញអ្នកប្រើប្រាស់' : lang === 'vi' ? 'Không tìm thấy người dùng' : 'No users found'}
                    </p>
                  </div>
                ) : filteredUsers.map((u) => (
                  <div key={u.id} className={`p-4 ${isDarkMode ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'} transition-colors`}>
                    {/* User Info */}
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {u.profile_image ? (
                          <img src={u.profile_image} alt={u.email} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-sm font-bold text-white">{u.email.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-bold text-sm ${isDarkMode ? 'text-slate-200' : 'text-slate-900'} truncate`}>
                          {u.email}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            u.role === 'admin' 
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' 
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                          }`}>
                            {u.role === 'admin' ? (lang === 'kh' ? 'អ្នកគ្រប់គ្រង' : lang === 'vi' ? 'Quản trị viên' : 'Admin') : (lang === 'kh' ? 'អ្នកប្រើប្រាស់' : lang === 'vi' ? 'Người dùng' : 'User')}
                          </span>
                          {u.id === user?.id && (
                            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">({lang === 'kh' ? 'អ្នក' : lang === 'vi' ? 'Bạn' : 'You'})</span>
                          )}
                        </div>
                        <p className={`text-[11px] ${isDarkMode ? 'text-slate-500' : 'text-slate-600'} mt-1`}>
                          {formatDate(u.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openPasswordModal(u)}
                        className="flex-1 px-3 py-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors font-semibold text-xs flex items-center justify-center gap-1.5"
                      >
                        <i className="fa-solid fa-key text-[10px]"></i>
                        <span>{lang === 'kh' ? 'ផ្លាស់ប្តូរ' : lang === 'vi' ? 'Đổi mật khẩu' : 'Change Password'}</span>
                      </button>
                      {u.id !== user?.id && (
                        <button
                          onClick={() => handleDeleteUser(u.id, u.email)}
                          disabled={u.role === 'admin' && users.filter(u => u.role === 'admin').length <= 1}
                          className="px-3 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <i className="fa-solid fa-trash text-sm"></i>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead className={`${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                    <tr>
                      <th className={`px-6 py-4 text-left text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                        {lang === 'kh' ? 'អ៊ីមែល' : lang === 'vi' ? 'Email' : 'Email'}
                      </th>
                      <th className={`px-6 py-4 text-left text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                        {lang === 'kh' ? 'តួនាទី' : lang === 'vi' ? 'Vai trò' : 'Role'}
                      </th>
                      <th className={`px-6 py-4 text-left text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                        {lang === 'kh' ? 'ថ្ងៃចូលរួម' : lang === 'vi' ? 'Ngày tham gia' : 'Joined'}
                      </th>
                      <th className={`px-6 py-4 text-right text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                        {lang === 'kh' ? 'សកម្មភាព' : lang === 'vi' ? 'Hành động' : 'Actions'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center">
                          <i className="fa-solid fa-search text-4xl text-slate-400 mb-4 block"></i>
                          <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600'} font-semibold`}>
                            {lang === 'kh' ? 'រកមិនឃើញអ្នកប្រើប្រាស់' : lang === 'vi' ? 'Không tìm thấy người dùng' : 'No users found'}
                          </p>
                        </td>
                      </tr>
                    ) : filteredUsers.map((u) => (
                      <tr key={u.id} className={`${isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'} transition-colors`}>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0 overflow-hidden">
                              {u.profile_image ? (
                                <img src={u.profile_image} alt={u.email} className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-xs font-bold text-white">{u.email.charAt(0).toUpperCase()}</span>
                              )}
                            </div>
                            <div>
                              <p className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                                {u.email}
                              </p>
                              {u.id === user?.id && (
                                <span className="text-xs text-indigo-600 font-bold">({lang === 'kh' ? 'អ្នក' : lang === 'vi' ? 'Bạn' : 'You'})</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                            u.role === 'admin' 
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' 
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                          }`}>
                            {u.role === 'admin' ? (lang === 'kh' ? 'អ្នកគ្រប់គ្រង' : lang === 'vi' ? 'Quản trị viên' : 'Admin') : (lang === 'kh' ? 'អ្នកប្រើប្រាស់' : lang === 'vi' ? 'Người dùng' : 'User')}
                          </span>
                        </td>
                        <td className={`px-6 py-4 text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openPasswordModal(u)}
                              className="px-3 py-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors font-semibold text-xs"
                              title="Change Password"
                            >
                              <i className="fa-solid fa-key mr-1"></i>
                              {lang === 'kh' ? 'ផ្លាស់ប្តូរពាក្យសម្ងាត់' : lang === 'vi' ? 'Đổi mật khẩu' : 'Change Password'}
                            </button>
                            {u.id !== user?.id && (
                              <button
                                onClick={() => handleDeleteUser(u.id, u.email)}
                                disabled={u.role === 'admin' && users.filter(u => u.role === 'admin').length <= 1}
                                className="px-3 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors font-semibold text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                                title={u.role === 'admin' && users.filter(u => u.role === 'admin').length <= 1 ? 'Cannot delete the last admin' : 'Delete User'}
                              >
                                <i className="fa-solid fa-trash"></i>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Advanced Filter Modal */}
      {showAdvancedFilter && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-3xl shadow-2xl max-w-md w-full p-6 border`}>
            <div className="flex items-center justify-between mb-6">
              <h2 className={`text-2xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                {lang === 'kh' ? 'ម៉ាស៊ីនតម្រង់ទិន្នន័យ' : lang === 'vi' ? 'Bộ lọc nâng cao' : 'Advanced Filter'}
              </h2>
              <button
                onClick={() => setShowAdvancedFilter(false)}
                className={`text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors`}
              >
                <i className="fa-solid fa-xmark text-xl"></i>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} mb-2`}>
                  {lang === 'kh' ? 'តួនាទី' : lang === 'vi' ? 'Vai trò' : 'Role'}
                </label>
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value as 'ALL' | 'admin' | 'user')}
                  className={`w-full px-4 py-2 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200'} border rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all`}
                >
                  <option value="ALL">{lang === 'kh' ? 'ទាំងអស់' : lang === 'vi' ? 'Tất cả' : 'All Roles'}</option>
                  <option value="admin">{lang === 'kh' ? 'អ្នកគ្រប់គ្រង' : lang === 'vi' ? 'Quản trị viên' : 'Admin'}</option>
                  <option value="user">{lang === 'kh' ? 'អ្នកប្រើប្រាស់' : lang === 'vi' ? 'Người dùng' : 'User'}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} mb-2`}>
                    {lang === 'kh' ? 'ថ្ងៃចាប់ផ្តើម' : lang === 'vi' ? 'Từ ngày' : 'From Date'}
                  </label>
                  <input
                    type="date"
                    value={dateFrom ? new Date(parseInt(dateFrom)).toISOString().split('T')[0] : ''}
                    onChange={(e) => setDateFrom(e.target.value ? new Date(e.target.value).getTime().toString() : '')}
                    className={`w-full px-3 py-2 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200'} border rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all`}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} mb-2`}>
                    {lang === 'kh' ? 'ថ្ងៃបញ្ចប់' : lang === 'vi' ? 'Đến ngày' : 'To Date'}
                  </label>
                  <input
                    type="date"
                    value={dateTo ? new Date(parseInt(dateTo)).toISOString().split('T')[0] : ''}
                    onChange={(e) => setDateTo(e.target.value ? new Date(e.target.value).getTime().toString() : '')}
                    className={`w-full px-3 py-2 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200'} border rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all`}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  clearFilters();
                  setShowAdvancedFilter(false);
                }}
                className={`flex-1 px-4 py-3 ${isDarkMode ? 'bg-slate-700 hover:bg-slate-600' : 'bg-slate-200 hover:bg-slate-300'} font-bold rounded-xl transition-all`}
              >
                {lang === 'kh' ? 'សម្អាត' : lang === 'vi' ? 'Xóa' : 'Reset'}
              </button>
              <button
                onClick={() => setShowAdvancedFilter(false)}
                className="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all"
              >
                {lang === 'kh' ? 'យល់ព្រម' : lang === 'vi' ? 'Áp dụng' : 'Apply'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border shadow-2xl max-w-md w-full p-6`}>
            <h3 className={`text-xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} mb-4`}>
              {lang === 'kh' ? 'ផ្លាស់ប្តូរពាក្យសម្ងាត់' : lang === 'vi' ? 'Đổi mật khẩu' : 'Change Password'}
            </h3>
            <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-4`}>
              {lang === 'kh' ? 'ផ្លាស់ប្តូរពាក្យសម្ងាត់សម្រាប់៖' : lang === 'vi' ? 'Đổi mật khẩu cho:' : 'Change password for:'} <span className="font-bold">{selectedUser.email}</span>
            </p>
            
            <div className="mb-6">
              <label className={`block text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} mb-2`}>
                {lang === 'kh' ? 'ពាក្យសម្ងាត់ថ្មី' : lang === 'vi' ? 'Mật khẩu mới' : 'New Password'}
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={lang === 'kh' ? 'បញ្ចូលពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ៦ តួ)' : lang === 'vi' ? 'Nhập mật khẩu mới (ít nhất 6 ký tự)' : 'Enter new password (min 6 chars)'}
                className={`w-full px-4 py-3 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200'} border rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all`}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleChangePassword}
                disabled={!newPassword || newPassword.length < 6}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white font-bold py-3 px-6 rounded-xl transition-all disabled:cursor-not-allowed"
              >
                {lang === 'kh' ? 'រក្សាទុក' : lang === 'vi' ? 'Lưu' : 'Save'}
              </button>
              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setNewPassword('');
                  setSelectedUser(null);
                }}
                className={`flex-1 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-200 hover:bg-slate-300'} font-bold py-3 px-6 rounded-xl transition-all`}
              >
                {lang === 'kh' ? 'បោះបង់' : lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Admin Modal */}
      {showCreateAdminModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl border shadow-2xl max-w-md w-full p-6`}>
            <h3 className={`text-xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} mb-4`}>
              {lang === 'kh' ? 'បង្កើតគណនីអ្នកគ្រប់គ្រង' : lang === 'vi' ? 'Tạo tài khoản quản trị' : 'Create Admin Account'}
            </h3>
            
            <div className="mb-4">
              <label className={`block text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} mb-2`}>
                {lang === 'kh' ? 'អ៊ីមែល' : lang === 'vi' ? 'Email' : 'Email'}
              </label>
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder={lang === 'kh' ? 'បញ្ចូលអ៊ីមែល' : lang === 'vi' ? 'Nhập email' : 'Enter email'}
                className={`w-full px-4 py-3 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200'} border rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all`}
              />
            </div>

            <div className="mb-6">
              <label className={`block text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} mb-2`}>
                {lang === 'kh' ? 'ពាក្យសម្ងាត់' : lang === 'vi' ? 'Mật khẩu' : 'Password'}
              </label>
              <input
                type="password"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder={lang === 'kh' ? 'បញ្ចូលពាក្យសម្ងាត់ (យ៉ាងតិច ៦ តួ)' : lang === 'vi' ? 'Nhập mật khẩu (ít nhất 6 ký tự)' : 'Enter password (min 6 chars)'}
                className={`w-full px-4 py-3 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200'} border rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all`}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleCreateAdmin}
                disabled={!newAdminEmail || !newAdminPassword || newAdminPassword.length < 6 || !newAdminEmail.includes('@')}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white font-bold py-3 px-6 rounded-xl transition-all disabled:cursor-not-allowed"
              >
                {lang === 'kh' ? 'បង្កើត' : lang === 'vi' ? 'Tạo' : 'Create'}
              </button>
              <button
                onClick={() => {
                  setShowCreateAdminModal(false);
                  setNewAdminEmail('');
                  setNewAdminPassword('');
                  setCreateAdminError(null);
                }}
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
