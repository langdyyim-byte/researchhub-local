import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { translations, Language } from '../translations';

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [lang, setLang] = useState<Language>('en');

  // Load saved language preference
  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang');
    if (savedLang === 'kh' || savedLang === 'en' || savedLang === 'vi') {
      setLang(savedLang as Language);
    }
  }, []);

  // Save language preference
  const handleLanguageChange = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem('app_lang', newLang);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!email || !password) {
      setError(lang === 'kh' ? 'សូមបំពេញអ៊ីមែល និងពាក្យសម្ងាត់' : lang === 'vi' ? 'Vui lòng điền email và mật khẩu' : 'Please fill in email and password');
      return;
    }
    
    if (isRegister && password.length < 6) {
      setError(lang === 'kh' ? 'ពាក្យសម្ងាត់ត្រូវតែមានយ៉ាងតិច 6 តួអក្សរ' : lang === 'vi' ? 'Mật khẩu phải có ít nhất 6 ký tự' : 'Password must be at least 6 characters');
      return;
    }
    
    setIsLoading(true);

    try {
      if (isRegister) {
        await register(email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const t = translations[lang];

  return (
    <div className={`min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center px-4 ${lang === 'kh' ? 'font-khmer' : ''}`}>
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 p-8">
          {/* Language Selector */}
          <div className="flex justify-end mb-4">
            <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-0.5 border border-slate-200/50 dark:border-slate-700">
              <button
                type="button"
                onClick={() => handleLanguageChange('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors ${
                  lang === 'en' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('kh')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors ${
                  lang === 'kh' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                KH
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('vi')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors ${
                  lang === 'vi' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                VI
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center">
              <i className="fa-solid fa-brain text-white text-2xl"></i>
            </div>
          </div>

          <h1 className="text-3xl font-black text-center text-slate-900 dark:text-slate-100 mb-2">
            {t.appName}
          </h1>
          <p className="text-center text-slate-500 dark:text-slate-400 mb-8">
            {isRegister 
              ? (lang === 'kh' ? 'បង្កើតគណនីរបស់អ្នក' : lang === 'vi' ? 'Tạo tài khoản của bạn' : 'Create your account')
              : (lang === 'kh' ? 'សូមស្វាគមន៍ការត្រឡប់មកវិញ' : lang === 'vi' ? 'Chào mừng trở lại' : 'Welcome back')
            }
          </p>

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-200 text-sm font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                {lang === 'kh' ? 'អ៊ីមែល' : lang === 'vi' ? 'Email' : 'Email'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={lang === 'kh' ? 'បញ្ចូលអ៊ីមែលរបស់អ្នក' : lang === 'vi' ? 'Nhập email của bạn' : 'Enter your email'}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:bg-white dark:focus:bg-slate-950 outline-none transition-all dark:text-slate-200"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                {lang === 'kh' ? 'ពាក្យសម្ងាត់' : lang === 'vi' ? 'Mật khẩu' : 'Password'}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister 
                  ? (lang === 'kh' ? 'យ៉ាងតិច 6 តួអក្សរ' : lang === 'vi' ? 'Tối thiểu 6 ký tự' : 'Min 6 characters')
                  : (lang === 'kh' ? 'បញ្ចូលពាក្យសម្ងាត់' : lang === 'vi' ? 'Nhập mật khẩu' : 'Enter password')
                }
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:bg-white dark:focus:bg-slate-950 outline-none transition-all dark:text-slate-200"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-bold py-3 rounded-2xl shadow-lg dark:shadow-indigo-950/20 transition-all active:scale-95 disabled:opacity-50"
            >
              {isLoading 
                ? (lang === 'kh' ? 'កំពុងដំណើរការ...' : lang === 'vi' ? 'Đang tải...' : 'Loading...')
                : isRegister 
                  ? (lang === 'kh' ? 'បង្កើតគណនី' : lang === 'vi' ? 'Tạo tài khoản' : 'Create Account')
                  : (lang === 'kh' ? 'ចូល' : lang === 'vi' ? 'Đăng nhập' : 'Sign In')
              }
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
            <p className="text-center text-slate-600 dark:text-slate-400 text-sm">
              {isRegister 
                ? (lang === 'kh' ? 'មានគណនីរួចហើយ?' : lang === 'vi' ? 'Đã có tài khoản?' : 'Already have an account?')
                : (lang === 'kh' ? 'មិនទាន់មានគណនី?' : lang === 'vi' ? 'Chưa có tài khoản?' : "Don't have an account?")
              }{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError('');
                  setEmail('');
                  setPassword('');
                }}
                className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
              >
                {isRegister 
                  ? (lang === 'kh' ? 'ចូល' : lang === 'vi' ? 'Đăng nhập' : 'Sign In')
                  : (lang === 'kh' ? 'ចុះឈ្មោះ' : lang === 'vi' ? 'Đăng ký' : 'Sign Up')
                }
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
