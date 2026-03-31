import React, { useEffect, useState } from 'react';
import { User } from '../types';

interface WelcomePopupProps {
  user: User;
  isDarkMode: boolean;
  lang: 'en' | 'kh' | 'vi';
  onClose: () => void;
}

export const WelcomePopup: React.FC<WelcomePopupProps> = ({ user, isDarkMode, lang, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Trigger animation after mount
    setTimeout(() => setIsVisible(true), 100);

    // Auto-close after 3 seconds
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 300); // Wait for fade-out animation
    }, 3000);

    return () => clearTimeout(timer);
  }, [onClose]);

  const getWelcomeMessage = () => {
    if (user.role === 'admin') {
      return {
        en: 'Welcome back, Admin!',
        kh: 'ស្វាគមន៍មកវិញ អ្នកគ្រប់គ្រង!',
        vi: 'Chào mừng trở lại, Quản trị viên!'
      };
    }
    return {
      en: `Welcome back, ${user.email}!`,
      kh: `ស្វាគមន៍មកវិញ ${user.email}!`,
      vi: `Chào mừng trở lại, ${user.email}!`
    };
  };

  const getSubtitle = () => {
    if (user.role === 'admin') {
      return {
        en: 'Ready to manage the platform',
        kh: 'ត្រៀមខ្លួនក្នុងការគ្រប់គ្រងវេទិកា',
        vi: 'Sẵn sàng quản lý nền tảng'
      };
    }
    return {
      en: 'Ready to explore research',
      kh: 'ត្រៀមខ្លួនក្នុងការស្វែងរកការស្រាវជ្រាវ',
      vi: 'Sẵn sàng khám phá nghiên cứu'
    };
  };

  const welcomeMessage = getWelcomeMessage();
  const subtitle = getSubtitle();

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center px-4 transition-all duration-300 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
    >
      <div
        className={`relative w-full max-w-md transform transition-all duration-300 ${
          isVisible ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'
        }`}
      >
        <div
          className={`${
            isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
          } border rounded-3xl shadow-2xl overflow-hidden`}
        >
          {/* Header with Icon */}
          <div className="relative pt-8 pb-6 px-6 text-center">
            <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 opacity-10"></div>
            
            <div className="relative">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                <i className={`fa-solid ${user.role === 'admin' ? 'fa-user-shield' : 'fa-user-circle'} text-white text-3xl`}></i>
              </div>
              
              <h2 className={`text-2xl font-black mb-2 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                {welcomeMessage[lang]}
              </h2>
              
              <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {subtitle[lang]}
              </p>
            </div>
          </div>

          {/* Success Animation */}
          <div className="px-6 pb-8">
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center animate-bounce">
                <i className="fa-solid fa-check text-green-600 dark:text-green-400 text-2xl"></i>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className={`h-1 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'} overflow-hidden`}>
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 transition-all duration-[3000ms] ease-linear"
              style={{ width: isVisible ? '100%' : '0%' }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};
