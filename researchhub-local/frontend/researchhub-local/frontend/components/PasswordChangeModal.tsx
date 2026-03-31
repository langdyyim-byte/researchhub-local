import React, { useState } from 'react';
import { translations, Language } from '../translations';

// ប្រភេទ Props សម្រាប់ Modal ផ្លាស់ប្តូរពាក្យសម្ងាត់ - Props interface for password change modal
interface PasswordChangeModalProps {
  isOpen: boolean;           // បើកជើងឬបិទ - Open or closed
  onClose: () => void;       // ចុចក្រោយពេលបិទ modal - Function to close modal
  onSubmit: (oldPassword: string, newPassword: string) => Promise<void>; // ជូនពាក្យសម្ងាត់ - Submit passwords
  lang: Language;            // ភាសា - Language
}

// កោម្ពូន័ន Modal សម្រាប់ផ្លាស់ប្តូរពាក្យសម្ងាត់ - Password change modal component
export const PasswordChangeModal: React.FC<PasswordChangeModalProps> = ({ isOpen, onClose, onSubmit, lang }) => {
  const t = translations[lang].passwordChange;
  
  // ស្ថានភាពសម្រាប់ប្រឡុកទ្រង់ - State for input fields
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');              // សារកំហុស - Error message
  const [isLoading, setIsLoading] = useState(false);   // ស្ថានភាពកំពុងដំណើរការ - Loading state
  
  // ស្ថានភាពបង្ហាញ/លាក់ពាក្យសម្ងាត់ - State to show/hide passwords
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (!isOpen) return null; // ប្រសិនបើមិនបើក មិនបង្ហាញអ្វីឡើយ - If not open, don't render anything

  // ចុចក្រោយពេលបញ្ជូនប្រឡុក - Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // ពិនិត្យថាបានបំពេញប្រឡុកទាំងអស់ - Check if all fields are filled
    if (!oldPassword || !newPassword || !confirmPassword) {
      setError('All fields are required');
      return;
    }

    // ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងទាប 6 តួអក្សរ - New password must be at least 6 characters
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }

    // ពិនិត្យពាក្យសម្ងាត់ថ្មីត្រូវគ្នាជាមួយគ្នា - Check if new passwords match
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    // ពាក្យសម្ងាត់ថ្មីត្រូវតេផ្សេងពីពាក្យសម្ងាត់ចាស់ - New password must be different from old password
    if (oldPassword === newPassword) {
      setError('New password must be different from current password');
      return;
    }

    try {
      setIsLoading(true);
      await onSubmit(oldPassword, newPassword); // បញ្ជូនសំណើ - Submit request
      // សម្អាតប្រឡុកទ្រង់ - Clear form fields
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md max-h-[95vh] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-700 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              {t.title}
            </h2>
            <button
              onClick={handleClose}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              disabled={isLoading}
            >
              <i className="fa-solid fa-times text-xl"></i>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3 sm:space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-200 text-sm font-semibold">
              {error}
            </div>
          )}

          <div className="space-y-3 sm:space-y-4">
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                {t.currentPassword}
              </label>
              <div className="relative">
                <input
                  type={showOldPassword ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-10 sm:pr-12 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder={t.placeholderCurrent}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-2 sm:p-1"
                  disabled={isLoading}
                >
                  <i className={`fa-solid ${showOldPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm sm:text-base`}></i>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                {t.newPassword}
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-10 sm:pr-12 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder={t.placeholderNew}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-2 sm:p-1"
                  disabled={isLoading}
                >
                  <i className={`fa-solid ${showNewPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm sm:text-base`}></i>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5 sm:mb-2">
                {t.confirmPassword}
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-10 sm:pr-12 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder={t.placeholderConfirm}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-2 sm:p-1"
                  disabled={isLoading}
                >
                  <i className={`fa-solid ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm sm:text-base`}></i>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-3 sm:p-4">
            <div className="flex items-start gap-2 sm:gap-3">
              <i className="fa-solid fa-info-circle text-amber-600 dark:text-amber-400 mt-0.5 text-sm sm:text-base shrink-0"></i>
              <div className="text-xs sm:text-sm text-amber-800 dark:text-amber-200">
                <p className="font-semibold mb-1">{t.important}</p>
                <ul className="list-disc list-inside space-y-0.5 sm:space-y-1">
                  <li>{t.info1}</li>
                  <li>{t.info2}</li>
                  <li>{t.info3}</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex gap-2 sm:gap-3 pt-3 sm:pt-4 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 sm:px-6 py-2.5 sm:py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm sm:text-base font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              disabled={isLoading}
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 px-4 sm:px-6 py-2.5 sm:py-3 bg-indigo-600 text-white rounded-xl text-sm sm:text-base font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-1.5 sm:gap-2">
                  <i className="fa-solid fa-spinner fa-spin text-sm sm:text-base"></i>
                  <span className="hidden xs:inline">{t.submitting}</span>
                  <span className="xs:hidden">...</span>
                </span>
              ) : (
                t.submit
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
