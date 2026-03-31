import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { translations, Language } from '../translations';
import { submitPasswordChangeRequest, getUserPasswordChangeRequests } from '../authService';
import { PasswordChangeModal } from '../components/PasswordChangeModal';
import { NotificationBell } from '../components/NotificationBell';

interface ProfilePageProps {
  lang: Language;
  isDarkMode: boolean;
  onBack: () => void;
  itemCount?: number; // ចំនួនធាតុស្រាវជ្រាវរបស់អ្នកប្រើប្រាស់ - User's research items count
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ lang, isDarkMode, onBack, itemCount = 0 }) => {
  const { user, logout, updateProfile, refreshUser } = useAuth();
  const t = translations[lang];
  const [itemCountState, setItemCountState] = useState(itemCount);
  const [joinDate, setJoinDate] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showImageOptions, setShowImageOptions] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [hasPendingPasswordRequest, setHasPendingPasswordRequest] = useState(false);

  const checkPendingPasswordRequest = async () => {
    try {
      const requests = await getUserPasswordChangeRequests();
      const pending = requests.some(req => req.status === 'pending');
      setHasPendingPasswordRequest(pending);
    } catch (error) {
      console.error('Failed to check password requests:', error);
    }
  };

  useEffect(() => {
    // Load user profile on mount
    refreshUser().catch(console.error);
    checkPendingPasswordRequest();

    // Update item count from prop - ធ្វើបច្ចុប្បន្នភាពចំនួនធាតុពី prop
    setItemCountState(itemCount);

    // Calculate join date (user.createdAt if available, else use today)
    const today = new Date();
    setJoinDate(today.toLocaleDateString(lang === 'kh' ? 'km-KH' : lang === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }));
  }, [lang, itemCount]);

  const getInitials = (email: string): string => {
    return email.split('@')[0].substring(0, 2).toUpperCase();
  };

  const handleLogout = () => {
    logout();
    onBack();
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      alert(lang === 'kh' ? 'រូបភាពធំពេក (អតិបរមា ២MB)' : lang === 'vi' ? 'Hình ảnh quá lớn (tối đa 2MB)' : 'Image too large (max 2MB)');
      return;
    }

    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        await updateProfile(base64);
        setShowImageOptions(false);
        alert(lang === 'kh' ? 'បានធ្វើបច្ចុប្បន្នភាពរូបភាពដោយជោគជ័យ!' : lang === 'vi' ? 'Cập nhật ảnh thành công!' : 'Profile image updated!');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      alert(lang === 'kh' ? 'បរាជ័យក្នុងការធ្វើបច្ចុប្បន្នភាពរូបភាព' : lang === 'vi' ? 'Không thể cập nhật ảnh' : 'Failed to update image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    if (!confirm(lang === 'kh' ? 'លុបរូបភាពប្រវត្តិរូប?' : lang === 'vi' ? 'Xóa ảnh đại diện?' : 'Remove profile image?')) return;
    
    setIsUploading(true);
    try {
      await updateProfile('');
      setShowImageOptions(false);
      alert(lang === 'kh' ? 'បានលុបរូបភាពដោយជោគជ័យ!' : lang === 'vi' ? 'Đã xóa ảnh!' : 'Image removed!');
    } catch (error) {
      alert(lang === 'kh' ? 'បរាជ័យក្នុងការលុបរូបភាព' : lang === 'vi' ? 'Không thể xóa ảnh' : 'Failed to remove image');
    } finally {
      setIsUploading(false);
    }
  };

  const handlePasswordChangeRequest = async (oldPassword: string, newPassword: string) => {
    await submitPasswordChangeRequest(oldPassword, newPassword);
    setHasPendingPasswordRequest(true);
    alert(lang === 'kh' ? 'សំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ត្រូវបានដាក់ស្នើជោគជ័យ! រង់ចាំការអនុម័តពីអ្នកគ្រប់គ្រង។' : 
          lang === 'vi' ? 'Yêu cầu đổi mật khẩu đã được gửi! Đợi quản trị viên phê duyệt.' :
          'Password change request submitted successfully! Waiting for admin approval.');
  };
  const handleNotificationNavigation = (type: string, relatedId?: string | null) => {
    // For password change notifications, user can see the status
    // No specific navigation needed, notification provides all info
    if (type === 'password_change_approved' || type === 'password_change_rejected') {
      // Refresh pending status
      checkPendingPasswordRequest();
    }
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gradient-to-br from-slate-950 to-slate-900' : 'bg-gradient-to-br from-slate-50 to-slate-100'} transition-colors ${lang === 'kh' ? 'font-khmer' : ''}`}>
      {/* Header */}
      <div className={`sticky top-0 z-40 ${isDarkMode ? 'bg-slate-900/80' : 'bg-white/80'} backdrop-blur-md border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'} px-4 md:px-8 py-4`}>
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className={`flex items-center gap-2 ${isDarkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'} transition-colors font-semibold`}
          >
            <i className="fa-solid fa-arrow-left"></i>
            {lang === 'kh' ? 'ត្រឡប់ក្រោយ' : 'Back'}
          </button>
          <NotificationBell isDarkMode={isDarkMode} lang={lang} onNavigate={handleNotificationNavigation} />
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-12">
        {/* Profile Card */}
        <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-3xl border shadow-2xl overflow-hidden`}>
          {/* Background Header */}
          <div className="h-32 bg-gradient-to-r from-indigo-600 to-indigo-500"></div>

          {/* Profile Content */}
          <div className="px-8 pb-8">
            {/* Avatar */}
            <div className="flex flex-col items-center -mt-16 mb-6">
              <div className="relative group">
                <div className={`w-32 h-32 rounded-full ${isDarkMode ? 'bg-slate-800 border-4 border-slate-900' : 'bg-slate-100 border-4 border-white'} flex items-center justify-center shadow-xl overflow-hidden`}>
                  {user?.profile_image ? (
                    <img src={user.profile_image} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-5xl font-black text-indigo-600">{getInitials(user?.email || '')}</span>
                  )}
                </div>
                <button
                  onClick={() => setShowImageOptions(!showImageOptions)}
                  disabled={isUploading}
                  className="absolute bottom-1 right-1 w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-xl transition-all active:scale-95 disabled:opacity-50 border-4 border-white dark:border-slate-900"
                  title={lang === 'kh' ? 'ផ្លាស់ប្តូររូបភាព' : lang === 'vi' ? 'Thay đổi ảnh' : 'Change Photo'}
                >
                  <i className={`fa-solid ${isUploading ? 'fa-spinner fa-spin' : 'fa-camera'} text-lg`}></i>
                </button>
              </div>

              {/* Image Upload Options */}
              {showImageOptions && (
                <div className={`mt-6 w-full max-w-xs ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} border rounded-2xl p-2 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200`}>
                  <p className={`text-xs font-bold uppercase tracking-wider px-4 py-2 ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                    {lang === 'kh' ? 'រូបភាពប្រវត្តិរូប' : lang === 'vi' ? 'Ảnh đại diện' : 'Profile Photo'}
                  </p>
                  <label className="block cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl ${isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'} transition-all group`}>
                      <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
                        <i className="fa-solid fa-upload text-indigo-600 dark:text-indigo-400 text-sm"></i>
                      </div>
                      <div className="flex-1">
                        <p className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                          {lang === 'kh' ? 'ផ្ទុកឡើងរូបភាព' : lang === 'vi' ? 'Tải ảnh lên' : 'Upload Photo'}
                        </p>
                        <p className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                          {lang === 'kh' ? 'ទំហំអតិបរមា 2MB' : lang === 'vi' ? 'Tối đa 2MB' : 'Max 2MB'}
                        </p>
                      </div>
                      <i className={`fa-solid fa-chevron-right text-xs ${isDarkMode ? 'text-slate-600' : 'text-slate-400'} group-hover:translate-x-1 transition-transform`}></i>
                    </div>
                  </label>
                  {user?.profile_image && (
                    <button
                      onClick={handleRemoveImage}
                      disabled={isUploading}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'} transition-all group mt-1`}
                    >
                      <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
                        <i className="fa-solid fa-trash text-red-600 dark:text-red-400 text-sm"></i>
                      </div>
                      <div className="flex-1 text-left">
                        <p className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                          {lang === 'kh' ? 'លុបរូបភាព' : lang === 'vi' ? 'Xóa ảnh' : 'Remove Photo'}
                        </p>
                        <p className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                          {lang === 'kh' ? 'ត្រឡប់ទៅអក្សរ' : lang === 'vi' ? 'Quay về chữ cái' : 'Return to initials'}
                        </p>
                      </div>
                      <i className={`fa-solid fa-chevron-right text-xs ${isDarkMode ? 'text-slate-600' : 'text-slate-400'} group-hover:translate-x-1 transition-transform`}></i>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* User Info */}
            <div className="text-center mb-8">
              <h1 className={`text-3xl font-black ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} mb-2`}>
                {user?.email?.split('@')[0]?.charAt(0).toUpperCase() + user?.email?.split('@')[0]?.slice(1)}
              </h1>
              <p className={`text-sm ${isDarkMode ? 'text-slate-500' : 'text-slate-500'} font-semibold uppercase tracking-widest`}>
                Member
              </p>
              <p className={`text-xs ${isDarkMode ? 'text-slate-600' : 'text-slate-500'} mt-3 break-all`}>
                {user?.email}
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className={`${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-50'} rounded-2xl p-6 text-center`}>
                <div className="text-3xl font-black text-indigo-600 mb-2">{itemCountState}</div>
                <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {lang === 'kh' ? 'វិទ្យាសាស្ត្រ' : 'Research Items'}
                </p>
              </div>
              <div className={`${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-50'} rounded-2xl p-6 text-center`}>
                <div className="text-3xl font-black text-indigo-600 mb-2">📚</div>
                <p className={`text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {lang === 'kh' ? 'សកម្ម' : 'Active'}
                </p>
              </div>
            </div>

            {/* Info Section */}
            <div className="space-y-4 mb-8">
              <div className={`flex items-center justify-between p-4 rounded-xl ${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <i className="fa-solid fa-calendar text-indigo-600 text-lg w-5 text-center"></i>
                  <span className={`font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {lang === 'kh' ? 'ថ្ងៃចូលរួម' : 'Joined'}
                  </span>
                </div>
                <span className={`font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {joinDate}
                </span>
              </div>

              <div className={`flex items-center justify-between p-4 rounded-xl ${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <i className="fa-solid fa-shield text-indigo-600 text-lg w-5 text-center"></i>
                  <span className={`font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {lang === 'kh' ? 'តួនាទី' : 'Role'}
                  </span>
                </div>
                <span className={`font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {user?.role === 'admin' ? (lang === 'kh' ? 'អ្នកគ្រប់គ្រង' : 'Administrator') : (lang === 'kh' ? 'អ្នកប្រើប្រាស់' : 'User')}
                </span>
              </div>

              <div className={`flex items-center justify-between p-4 rounded-xl ${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <i className="fa-solid fa-lock text-indigo-600 text-lg w-5 text-center"></i>
                  <span className={`font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {lang === 'kh' ? 'ស្ថានភាព' : 'Status'}
                  </span>
                </div>
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></span>
                  <span className="font-semibold text-green-600">
                    {lang === 'kh' ? 'សកម្ម' : 'Active'}
                  </span>
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <button
                onClick={() => !hasPendingPasswordRequest && setShowPasswordModal(true)}
                disabled={hasPendingPasswordRequest}
                className={`w-full ${
                  hasPendingPasswordRequest 
                    ? 'bg-amber-500 cursor-not-allowed' 
                    : 'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-700 active:scale-95'
                } text-white font-bold py-4 px-6 rounded-2xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2`}
              >
                <i className={`fa-solid ${hasPendingPasswordRequest ? 'fa-clock' : 'fa-key'}`}></i>
                {hasPendingPasswordRequest 
                  ? (lang === 'kh' ? 'រង់ចាំការអនុម័ត' : lang === 'vi' ? 'Đang chờ phê duyệt' : 'Pending Approval')
                  : (lang === 'kh' ? 'ផ្លាស់ប្តូរពាក្យសម្ងាត់' : lang === 'vi' ? 'Đổi mật khẩu' : 'Change Password')
                }
              </button>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="w-full bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700 text-white font-bold py-4 px-6 rounded-2xl transition-all shadow-lg hover:shadow-xl active:scale-95 flex items-center justify-center gap-2"
              >
                <i className="fa-solid fa-sign-out-alt"></i>
                {lang === 'kh' ? 'ចាកចេញ' : lang === 'vi' ? 'Đăng xuất' : 'Logout'}
              </button>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="mt-8 text-center">
          <p className={`text-sm ${isDarkMode ? 'text-slate-500' : 'text-slate-600'}`}>
            {lang === 'kh' ? 'ResearchHub © 2024 - រក្សាសិទ្ធិគ្រប់យ៉ាង' : 'ResearchHub © 2024 - All rights reserved'}
          </p>
        </div>
      </div>

      {/* Password Change Modal */}
      <PasswordChangeModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onSubmit={handlePasswordChangeRequest}
        lang={lang}
      />
    </div>
  );
};
