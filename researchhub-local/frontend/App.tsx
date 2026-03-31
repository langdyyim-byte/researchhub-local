
import React, { useState, useEffect, useMemo } from 'react';
import { ResearchItem, ResearchType } from './types';
import { ResearchCard } from './components/ResearchCard';
import { ResearchForm } from './components/ResearchForm';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboard } from './pages/AdminDashboard';
import { UserDashboard } from './pages/UserDashboard';
import { NotificationBell } from './components/NotificationBell';
import { WelcomePopup } from './components/WelcomePopup';
import { translations, Language } from './translations';
import { marked } from 'marked';
import { createResearchItem, deleteResearchItem, fetchResearchItems, updateResearchItem } from './researchApi';
import { useAuth } from './contexts/AuthContext';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// Configure marked with syntax highlighting and custom renderer
const renderer = new marked.Renderer();

renderer.code = (code, language) => {
  const validLang = !!(language && (window as any).hljs.getLanguage(language));
  const highlighted = validLang 
    ? (window as any).hljs.highlight(code, { language }).value 
    : (window as any).hljs.highlightAuto(code).value;
  
  const langLabel = language || 'code';
  // Use base64 safely
  const encodedCode = btoa(unescape(encodeURIComponent(code)));

  return `
    <div class="code-container">
      <div class="code-header">
        <span>${langLabel}</span>
        <button class="copy-btn" onclick="copyToClipboard(this, '${encodedCode}')">
          <i class="fa-regular fa-copy"></i>
        </button>
      </div>
      <pre><code class="hljs ${language}">${highlighted}</code></pre>
    </div>
  `;
};

// Custom paragraph renderer for auto-code detection
renderer.paragraph = (text) => {
  const codePatterns = [
    /INSERT INTO/i, /SELECT .* FROM/i, /CREATE TABLE/i, /<?php/i, 
    /\$stmt->/i, /PDO::/i, /console\.log/i, /function\s+\w+\(/i,
    /prepare\("/i, /execute\(/i
  ];
  
  const isLikelyCode = codePatterns.some(pattern => pattern.test(text));
  
  if (isLikelyCode && text.length > 10) {
    const rawCode = text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    const encoded = btoa(unescape(encodeURIComponent(rawCode)));
    const highlighted = (window as any).hljs.highlightAuto(rawCode).value;
    
    return `
      <div class="code-container my-6">
        <div class="code-header"><span>Auto-Detected Block</span><button class="copy-btn" onclick="copyToClipboard(this, '${encoded}')"><i class="fa-regular fa-copy"></i></button></div>
        <pre><code class="hljs">${highlighted}</code></pre>
      </div>`;
  }
  
  return `<p>${text}</p>`;
};

marked.setOptions({
  renderer: renderer,
  breaks: true,
  gfm: true,
  silent: false
});

// Extract first image from markdown content
const extractFirstImage = (content: string): string | null => {
  // Match markdown image syntax: ![alt](url)
  const markdownImageRegex = /!\[.*?\]\((.*?)\)/;
  const markdownMatch = content.match(markdownImageRegex);
  if (markdownMatch && markdownMatch[1]) {
    return markdownMatch[1];
  }
  
  // Match HTML img tag: <img src="url">
  const htmlImageRegex = /<img[^>]+src=["']([^"']+)["']/i;
  const htmlMatch = content.match(htmlImageRegex);
  if (htmlMatch && htmlMatch[1]) {
    return htmlMatch[1];
  }
  
  return null;
};

// Get type style helper
const getTypeStyle = (type: ResearchType) => {
  switch (type) {
    case ResearchType.PAPER: return { bg: 'bg-indigo-50 dark:bg-indigo-900/30', text: 'text-indigo-600 dark:text-indigo-400', icon: 'fa-book-open', thumbnail: 'bg-gradient-to-br from-indigo-400 to-indigo-600' };
    case ResearchType.ARTICLE: return { bg: 'bg-emerald-50 dark:bg-emerald-900/30', text: 'text-emerald-600 dark:text-emerald-400', icon: 'fa-newspaper', thumbnail: 'bg-gradient-to-br from-emerald-400 to-emerald-600' };
    case ResearchType.LINK: return { bg: 'bg-blue-50 dark:bg-blue-900/30', text: 'text-blue-600 dark:text-blue-400', icon: 'fa-link', thumbnail: 'bg-gradient-to-br from-blue-400 to-blue-600' };
    case ResearchType.SNIPPET: return { bg: 'bg-slate-50 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400', icon: 'fa-code', thumbnail: 'bg-gradient-to-br from-slate-400 to-slate-600' };
    default: return { bg: 'bg-slate-50 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400', icon: 'fa-note-sticky', thumbnail: 'bg-gradient-to-br from-slate-400 to-slate-600' };
  }
};

const App: React.FC = () => {
  const { user, isLoading: authLoading, logout, showWelcome, hideWelcome } = useAuth();
  const [items, setItems] = useState<ResearchItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [dashboardSearchQuery, setDashboardSearchQuery] = useState('');
  const [showDashboardFilters, setShowDashboardFilters] = useState(false);
  const [dashboardFilterType, setDashboardFilterType] = useState<ResearchType | 'ALL'>('ALL');
  const [dashboardFilterTag, setDashboardFilterTag] = useState<string>('ALL');
  const [dashboardDateFrom, setDashboardDateFrom] = useState<string>('');
  const [dashboardDateTo, setDashboardDateTo] = useState<string>('');
  const [dashboardCurrentPage, setDashboardCurrentPage] = useState(1);
  const [selectedType, setSelectedType] = useState<ResearchType | 'ALL'>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [lang, setLang] = useState<Language>('en');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ResearchItem | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<ResearchItem | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showUserDashboard, setShowUserDashboard] = useState(false);
  const [trashedItems, setTrashedItems] = useState<ResearchItem[]>([]);
  const [showTrash, setShowTrash] = useState(false);
  const [trashSearchQuery, setTrashSearchQuery] = useState('');
  const [showTrashFilters, setShowTrashFilters] = useState(false);
  const [trashFilterType, setTrashFilterType] = useState<ResearchType | 'ALL'>('ALL');
  const [trashFilterTag, setTrashFilterTag] = useState<string>('ALL');
  const [trashDateFrom, setTrashDateFrom] = useState<string>('');
  const [trashDateTo, setTrashDateTo] = useState<string>('');
  const [selectedTrashItems, setSelectedTrashItems] = useState<Set<string>>(new Set());
  const [showMainFilters, setShowMainFilters] = useState(false);
  const [mainFilterTag, setMainFilterTag] = useState<string>('ALL');
  const [mainDateFrom, setMainDateFrom] = useState<string>('');
  const [mainDateTo, setMainDateTo] = useState<string>('');
  const [showMobileSettings, setShowMobileSettings] = useState(false);

  const t = translations[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang');
    if (savedLang === 'kh' || savedLang === 'en' || savedLang === 'vi') setLang(savedLang as Language);
    const savedTheme = localStorage.getItem('app_theme');
    if (savedTheme === 'dark') setIsDarkMode(true);
  }, []);

  // Reload language preference when user logs in
  useEffect(() => {
    if (user) {
      const savedLang = localStorage.getItem('app_lang');
      if (savedLang === 'kh' || savedLang === 'en' || savedLang === 'vi') {
        setLang(savedLang as Language);
      }
    }
  }, [user]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const { fetchTrashedItems } = await import('./researchApi');
        const [data, trashedData] = await Promise.all([
          fetchResearchItems(),
          fetchTrashedItems()
        ]);
        
        setItems(data);
        setTrashedItems(trashedData);
        setLoadError(null);
      } catch (error) {
        console.error(error);
        setLoadError('Unable to load data from the server.');
      } finally {
        setIsLoading(false);
      }
    };

    // Only load items after user is authenticated
    if (user) {
      loadData();
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem('app_lang', lang);
    // Update HTML element with language class for Khmer font
    const htmlElement = document.documentElement;
    htmlElement.classList.remove('lang-en', 'lang-kh');
    htmlElement.classList.add(`lang-${lang}`);
    htmlElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('app_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  const mainAllTags = useMemo(() => {
    const typeItems = selectedType === 'ALL' ? items : items.filter(i => i.type === selectedType);
    return Array.from(new Set(typeItems.flatMap(i => i.tags)));
  }, [items, selectedType]);

  const mainHasActiveFilters = useMemo(() => {
    return mainFilterTag !== 'ALL' || mainDateFrom !== '' || mainDateTo !== '';
  }, [mainFilterTag, mainDateFrom, mainDateTo]);

  const clearMainFilters = () => {
    setMainFilterTag('ALL');
    setMainDateFrom('');
    setMainDateTo('');
  };

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const query = searchQuery.trim().toLowerCase();
      
      // Type filter
      const matchesType = selectedType === 'ALL' || item.type === selectedType;
      if (!matchesType) return false;
      
      // Search query filter
      if (query) {
        const matchesSearch = item.title.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }
      
      // Tag filter
      if (mainFilterTag !== 'ALL' && !item.tags.includes(mainFilterTag)) return false;
      
      // Date range filters
      if (mainDateFrom) {
        const fromDate = new Date(mainDateFrom).getTime();
        if (item.createdAt < fromDate) return false;
      }
      
      if (mainDateTo) {
        const toDate = new Date(mainDateTo).setHours(23, 59, 59, 999);
        if (item.createdAt > toDate) return false;
      }
      
      return true;
    }).sort((a, b) => b.createdAt - a.createdAt);
  }, [items, searchQuery, selectedType, mainFilterTag, mainDateFrom, mainDateTo]);

  const dashboardSortedItems = useMemo(() => {
    return [...items].sort((a, b) => b.createdAt - a.createdAt);
  }, [items]);

  const dashboardAllTags = useMemo(() => {
    return Array.from(new Set(items.flatMap(i => i.tags)));
  }, [items]);

  const dashboardFilteredItems = useMemo(() => {
    const query = dashboardSearchQuery.trim().toLowerCase();
    return dashboardSortedItems.filter(item => {
      if (query) {
        const matchesSearch = item.title.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      if (dashboardFilterType !== 'ALL' && item.type !== dashboardFilterType) return false;

      if (dashboardFilterTag !== 'ALL' && !item.tags.includes(dashboardFilterTag)) return false;

      if (dashboardDateFrom) {
        const fromDate = new Date(dashboardDateFrom).getTime();
        if (item.createdAt < fromDate) return false;
      }

      if (dashboardDateTo) {
        const toDate = new Date(dashboardDateTo).getTime() + 86400000;
        if (item.createdAt > toDate) return false;
      }

      return true;
    });
  }, [dashboardDateFrom, dashboardDateTo, dashboardFilterTag, dashboardFilterType, dashboardSearchQuery, dashboardSortedItems]);

  const dashboardHasActiveFilters =
    dashboardFilterType !== 'ALL' ||
    dashboardFilterTag !== 'ALL' ||
    dashboardDateFrom !== '' ||
    dashboardDateTo !== '' ||
    dashboardSearchQuery.trim() !== '';

  const clearDashboardFilters = () => {
    setDashboardFilterType('ALL');
    setDashboardFilterTag('ALL');
    setDashboardDateFrom('');
    setDashboardDateTo('');
    setDashboardSearchQuery('');
    setDashboardCurrentPage(1);
  };

  const ITEMS_PER_PAGE = 5;

  const dashboardVisibleItems = useMemo(() => {
    const itemsToShow = dashboardHasActiveFilters ? dashboardFilteredItems : dashboardSortedItems;
    const startIndex = (dashboardCurrentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return itemsToShow.slice(startIndex, endIndex);
  }, [dashboardFilteredItems, dashboardHasActiveFilters, dashboardSortedItems, dashboardCurrentPage]);

  const dashboardTotalPages = useMemo(() => {
    const itemsToShow = dashboardHasActiveFilters ? dashboardFilteredItems : dashboardSortedItems;
    return Math.ceil(itemsToShow.length / ITEMS_PER_PAGE);
  }, [dashboardFilteredItems, dashboardHasActiveFilters, dashboardSortedItems]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setDashboardCurrentPage(1);
  }, [dashboardSearchQuery, dashboardFilterType, dashboardFilterTag, dashboardDateFrom, dashboardDateTo]);

  // Trash filters
  const trashAllTags = useMemo(() => {
    return Array.from(new Set(trashedItems.flatMap(i => i.tags)));
  }, [trashedItems]);

  const filteredTrashItems = useMemo(() => {
    const query = trashSearchQuery.trim().toLowerCase();
    return trashedItems.filter(item => {
      if (query) {
        const matchesSearch = item.title.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      if (trashFilterType !== 'ALL' && item.type !== trashFilterType) return false;

      if (trashFilterTag !== 'ALL' && !item.tags.includes(trashFilterTag)) return false;

      if (trashDateFrom) {
        const fromDate = new Date(trashDateFrom).getTime();
        if (item.createdAt < fromDate) return false;
      }

      if (trashDateTo) {
        const toDate = new Date(trashDateTo).getTime() + 86400000;
        if (item.createdAt > toDate) return false;
      }

      return true;
    });
  }, [trashSearchQuery, trashFilterType, trashFilterTag, trashDateFrom, trashDateTo, trashedItems]);

  const trashHasActiveFilters =
    trashFilterType !== 'ALL' ||
    trashFilterTag !== 'ALL' ||
    trashDateFrom !== '' ||
    trashDateTo !== '' ||
    trashSearchQuery.trim() !== '';

  const clearTrashFilters = () => {
    setTrashFilterType('ALL');
    setTrashFilterTag('ALL');
    setTrashDateFrom('');
    setTrashDateTo('');
    setTrashSearchQuery('');
  };

  // Show login page if not authenticated
  if (!authLoading && !user) {
    return <LoginPage />;
  }

  // Show admin dashboard if user is admin
  if (user?.role === 'admin') {
    return (
      <>
        <AdminDashboard 
          lang={lang} 
          isDarkMode={isDarkMode} 
          onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          onToggleLang={() => setLang(lang === 'en' ? 'kh' : lang === 'kh' ? 'vi' : 'en')}
        />
        {showWelcome && user && (
          <WelcomePopup
            user={user}
            isDarkMode={isDarkMode}
            lang={lang}
            onClose={hideWelcome}
          />
        )}
      </>
    );
  }

  // Handler functions
  const handleAddItem = async (item: ResearchItem) => {
    try {
      const savedItem = await createResearchItem(item);
      setItems(prev => [savedItem, ...prev]);
      setShowForm(false);
      setLoadError(null);
    } catch (error) {
      console.error(error);
      setLoadError('Failed to save research to the server.');
      alert('Could not save to the server. Please ensure the backend is running.');
    }
  };

  const handleDeleteItem = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    
    if (!window.confirm((t as any).moveToTrash)) return;

    try {
      const { moveToTrash } = await import('./researchApi');
      await moveToTrash(id);
      
      // Move to trash in UI
      setTrashedItems(prev => [...prev, item]);
      setItems(prev => prev.filter(i => i.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
      setLoadError(null);
    } catch (error) {
      console.error(error);
      setLoadError('Failed to move item to trash.');
      alert('Failed to move to trash. Please try again.');
    }
  };

  const handleRestoreItem = async (id: string) => {
    const item = trashedItems.find(i => i.id === id);
    if (!item) return;

    if (!window.confirm((t as any).restoreConfirm)) return;

    try {
      const { restoreFromTrash } = await import('./researchApi');
      await restoreFromTrash(id);
      
      // Restore from trash in UI
      setItems(prev => [...prev, item]);
      setTrashedItems(prev => prev.filter(i => i.id !== id));
      setLoadError(null);
    } catch (error) {
      console.error(error);
      setLoadError('Failed to restore item.');
      alert('Failed to restore. Please try again.');
    }
  };

  const handlePermanentDelete = async (id: string) => {
    if (!window.confirm(t.deleteConfirm)) return;

    try {
      await deleteResearchItem(id);
      setTrashedItems(prev => prev.filter(i => i.id !== id));
      setSelectedTrashItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
      setLoadError(null);
    } catch (error) {
      console.error(error);
      setLoadError('Failed to delete research on the server.');
      alert('Delete failed. Please try again once the server is reachable.');
    }
  };

  const handleToggleTrashItem = (id: string) => {
    setSelectedTrashItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleSelectAllTrash = () => {
    if (selectedTrashItems.size === filteredTrashItems.length) {
      setSelectedTrashItems(new Set());
    } else {
      setSelectedTrashItems(new Set(filteredTrashItems.map(item => item.id)));
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedTrashItems.size === 0) return;
    
    const count = selectedTrashItems.size;
    const confirmMessage = lang === 'kh' 
      ? `លុប ${count} ធាតុដែលបានជ្រើសរើសរៀងរហូត?`
      : lang === 'vi'
      ? `Xóa vĩnh viễn ${count} mục đã chọn?`
      : `Permanently delete ${count} selected item${count > 1 ? 's' : ''}?`;
    
    if (!window.confirm(confirmMessage)) return;

    try {
      await Promise.all(Array.from(selectedTrashItems).map(id => deleteResearchItem(id)));
      setTrashedItems(prev => prev.filter(i => !selectedTrashItems.has(i.id)));
      setSelectedTrashItems(new Set());
      setLoadError(null);
    } catch (error) {
      console.error(error);
      setLoadError('Failed to delete items on the server.');
      alert('Delete failed. Please try again once the server is reachable.');
    }
  };

  const handleUpdateItem = async (id: string, updatedData: Omit<ResearchItem, 'id' | 'createdAt'>) => {
    try {
      await updateResearchItem(id, updatedData);
      setItems(prev => prev.map(item => 
        item.id === id 
          ? { ...item, ...updatedData }
          : item
      ));
      setEditingItem(null);
      setShowForm(false);
      if (selectedItem?.id === id) {
        setSelectedItem({ ...selectedItem, ...updatedData });
      }
      setLoadError(null);
    } catch (error) {
      console.error(error);
      setLoadError('Failed to update research on the server.');
      alert('Update failed. Please try again once the server is reachable.');
    }
  };

  const handleNotificationNavigation = (type: string, relatedId?: string | null) => {
    // For users in main app, navigate to profile if it's a password change notification
    if (type === 'password_change_approved' || type === 'password_change_rejected') {
      setShowProfile(true);
    }
  };

  // Show profile page if requested
  if (showProfile && user) {
    return <ProfilePage lang={lang} isDarkMode={isDarkMode} onBack={() => setShowProfile(false)} itemCount={items.length} />;
  }

  const decodeHtmlEntities = (value: string) => {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = value;
    return textarea.value;
  };

  const renderMarkdown = (content: string) => {
    try {
      const decodedContent = decodeHtmlEntities(content)
        .replace(/&lt;!\[image\]\((.*?)\)&gt;/g, "![image]($1)")
        .replace(/!\[image\]\((.*?)\)/g, "![image]($1)");

      return { __html: marked.parse(decodedContent) };
    } catch (e) {
      return { __html: content };
    }
  };

  // Focused Immersive Reader View
  if (selectedItem) {
    return (
      <div className={`fixed inset-0 bg-white dark:bg-slate-950 z-[100] flex flex-col overflow-hidden animate-in fade-in duration-300 ${lang === 'kh' ? 'font-khmer' : ''}`}>
        <header className="h-20 px-6 md:px-12 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between bg-white/80 dark:bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
          <button 
            onClick={() => setSelectedItem(null)}
            className="flex items-center gap-3 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all font-bold group"
          >
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/30 transition-colors">
              <i className="fa-solid fa-arrow-left"></i>
            </div>
            <span className={`hidden md:inline uppercase font-black ${lang === 'kh' ? 'text-[11px]' : 'text-[10px] tracking-widest'}`}>
              {t.backToLibrary}
            </span>
          </button>

          <div className="flex items-center gap-4">
            <span className={`bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-3 py-1 rounded-lg font-black uppercase text-[10px] tracking-widest`}>
              {(t as any)[selectedItem.type]}
            </span>
            <button 
              onClick={() => {
                setSelectedItem(null);
                setEditingItem(selectedItem);
                setShowForm(true);
                setShowUserDashboard(false);
              }}
              className="text-slate-400 dark:text-slate-600 hover:text-amber-500 dark:hover:text-amber-400 p-2 transition-colors"
            >
              <i className="fa-solid fa-pencil text-sm"></i>
            </button>
            <button 
              onClick={() => handleDeleteItem(selectedItem.id)}
              className="text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 p-2 transition-colors"
            >
              <i className="fa-solid fa-trash-can text-sm"></i>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-950 no-scrollbar">
          <div className="max-w-4xl mx-auto px-6 py-12 md:py-16">
            <div className="mb-12">
              <span className={`font-black text-indigo-500 dark:text-indigo-400 uppercase ${lang === 'kh' ? 'text-[11px]' : 'text-[9px] tracking-[0.28em]'}`}>
                {new Date(selectedItem.createdAt).toLocaleDateString(lang === 'kh' ? 'km-KH' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
              <h1 className="text-xl md:text-3xl font-black text-slate-900 dark:text-slate-100 leading-tight mt-3 mb-4 tracking-tight">
                {selectedItem.title}
              </h1>
            </div>

            {selectedItem.summary && (
              <div className="insight-callout">
                <div className="insight-label">
                  <i className="fa-solid fa-bolt-lightning"></i>
                  {t.keyInsight}
                </div>
                <div className="insight-text">
                  "{selectedItem.summary}"
                </div>
              </div>
            )}

            <div 
              className="prose-content antialiased mb-20"
              dangerouslySetInnerHTML={renderMarkdown(selectedItem.content)}
            ></div>

            <div className="border-t border-slate-50 dark:border-slate-800 pt-10 flex flex-col md:flex-row gap-8 justify-center items-center mb-24">
              {selectedItem.url && (
                <a 
                  href={selectedItem.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className={`bg-indigo-600 dark:bg-indigo-500 text-white font-black py-4 px-8 rounded-2xl shadow-xl shadow-indigo-200 dark:shadow-indigo-900/30 flex items-center justify-center gap-3 hover:scale-[1.03] active:scale-95 transition-all whitespace-nowrap min-w-[200px] ${lang === 'kh' ? 'text-sm' : 'text-[11px] tracking-widest uppercase'}`}
                >
                  {t.accessSource}
                  <i className="fa-solid fa-arrow-up-right-from-square text-[0.8em] opacity-80"></i>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden ${lang === 'kh' ? 'font-khmer' : ''}`}>
      <aside className={`hidden lg:flex ${isSidebarOpen ? 'w-72' : 'w-20'} bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 flex-col z-40`}>
        <div className="p-6 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800">
          <div className="bg-indigo-600 min-w-[40px] h-10 rounded-xl flex items-center justify-center shadow-lg">
            <i className="fa-solid fa-brain text-white text-lg"></i>
          </div>
          {isSidebarOpen && <span className="font-black text-2xl tracking-tight text-slate-900 dark:text-slate-100">{t.appName}</span>}
        </div>

        <nav className="flex-1 p-5 flex flex-col gap-2 overflow-y-auto no-scrollbar">
          <p className={`font-extrabold text-slate-500 dark:text-slate-500 uppercase px-3 mb-3 ${!isSidebarOpen ? 'text-center' : ''} ${lang === 'kh' ? 'text-xs' : 'text-xs tracking-wider'}`}>
            {isSidebarOpen ? t.collections : '•'}
          </p>
          <button onClick={() => {
            setShowUserDashboard(true);
            setShowTrash(false);
          }} className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all ${showUserDashboard && !showTrash ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 font-bold shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'}`}>
            <i className="fa-solid fa-chart-line w-5 text-center text-base"></i>
            {isSidebarOpen && <span className="text-[15px] font-semibold">{lang === 'kh' ? 'ផ្ទាំងគ្រប់គ្រង' : lang === 'vi' ? 'Bảng điều khiển' : 'Dashboard'}</span>}
          </button>
          {Object.values(ResearchType).map(type => (
            <button key={type} onClick={() => {
              setSelectedType(type);
              setShowUserDashboard(false);
              setShowForm(false);
              setEditingItem(null);
              setShowTrash(false);
            }} className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all ${selectedType === type && !showUserDashboard && !showTrash ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 font-bold shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'}`}>
              <i className={`fa-solid ${type === ResearchType.PAPER ? 'fa-book' : type === ResearchType.ARTICLE ? 'fa-newspaper' : type === ResearchType.LINK ? 'fa-link' : 'fa-code'} w-5 text-center text-base`}></i>
              {isSidebarOpen && <span className="text-[15px] font-semibold">{(t as any)[type]}</span>}
            </button>
          ))}
        </nav>
        <div className="p-5 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <button onClick={() => {
            setShowTrash(true);
            setShowUserDashboard(false);
            setShowForm(false);
            setEditingItem(null);
          }} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all ${showTrash ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 font-bold shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'}`}>
            <i className="fa-solid fa-trash w-5 text-center transition-transform duration-200 hover:scale-110 hover:rotate-12 text-base"></i>
            {isSidebarOpen && <span className="text-[15px] font-semibold">{(t as any).trash}</span>}
            {isSidebarOpen && trashedItems.length > 0 && <span className="ml-auto bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 text-xs font-bold px-2.5 py-1 rounded-full">{trashedItems.length}</span>}
          </button>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="w-full flex items-center justify-center p-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-xl transition-all hover:bg-slate-50 dark:hover:bg-slate-800">
            <i className={`fa-solid ${isSidebarOpen ? 'fa-angles-left' : 'fa-angles-right'} text-lg`}></i>
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 md:px-8 py-3 md:py-4">
          <div className="flex items-center justify-between gap-3 md:gap-4">
            {/* Mobile Title */}
            <h1 className="lg:hidden text-base font-black text-slate-900 dark:text-slate-100 truncate flex-1">
              {showUserDashboard ? (lang === 'kh' ? 'ផ្ទាំង' : lang === 'vi' ? 'Bảng' : 'Dashboard') : showTrash ? (t as any).trash : selectedType === 'ALL' ? t.everything : (t as any)[selectedType]}
            </h1>
            
            {/* Desktop - Spacer for left alignment */}
            <div className="hidden lg:block flex-1"></div>
            
            {/* Right side controls */}
            <div className="flex items-center gap-3 md:gap-4">
              {/* Notifications */}
              <NotificationBell isDarkMode={isDarkMode} lang={lang} onNavigate={handleNotificationNavigation} />
              
              {/* Divider */}
              <div className="hidden lg:block h-8 w-px bg-slate-200 dark:bg-slate-700"></div>
              
              {/* Desktop Add Button */}
              <button 
                onClick={() => {
                  setShowForm(true);
                  setShowUserDashboard(false);
                  setEditingItem(null);
                  setShowTrash(false);
                }} 
                className="hidden lg:flex bg-indigo-600 dark:bg-indigo-500 text-white font-bold py-2.5 px-6 rounded-xl hover:bg-indigo-700 dark:hover:bg-indigo-600 shadow-md hover:shadow-lg transition-all items-center gap-2.5 whitespace-nowrap active:scale-95"
              >
                <i className="fa-solid fa-plus text-sm"></i>
                <span>{t.addEntry}</span>
              </button>
              
              {/* Divider */}
              <div className="hidden lg:block h-8 w-px bg-slate-200 dark:bg-slate-700"></div>
              
              {/* Desktop controls - Settings Group */}
              <div className="hidden md:flex items-center gap-3">
                <button onClick={() => setIsDarkMode(!isDarkMode)} className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-indigo-400 flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all border border-transparent dark:border-slate-800">
                  <i className={`fa-solid ${isDarkMode ? 'fa-sun' : 'fa-moon'}`}></i>
                </button>
                <div className="bg-slate-100 dark:bg-slate-900 rounded-xl p-1 border border-slate-200/50 dark:border-slate-800">
                  <button onClick={() => setLang('en')} className={`px-4 py-2 rounded-lg text-xs font-black tracking-widest transition-all ${lang === 'en' ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}>EN</button>
                  <button onClick={() => setLang('kh')} className={`px-4 py-2 rounded-lg text-xs font-black tracking-widest transition-all ${lang === 'kh' ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}>KH</button>
                  <button onClick={() => setLang('vi')} className={`px-4 py-2 rounded-lg text-xs font-black tracking-widest transition-all ${lang === 'vi' ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}>VI</button>
                </div>
              </div>
              
              {/* Divider */}
              <div className="hidden lg:block h-8 w-px bg-slate-200 dark:bg-slate-700"></div>
              
              {/* Profile - Hidden on mobile, shown on desktop */}
              <button
                onClick={() => setShowProfile(true)}
                className="hidden lg:flex w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg hover:scale-105 items-center justify-center overflow-hidden active:scale-95 transition-all duration-200"
                title="View Profile"
              >
                {user?.profile_image ? (
                  <img src={user.profile_image} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sm font-bold text-white">{user?.email?.charAt(0).toUpperCase()}</span>
                )}
              </button>
              
              {/* Mobile Settings Menu Button */}
              <button
                onClick={() => setShowMobileSettings(!showMobileSettings)}
                className="md:hidden w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 flex items-center justify-center active:scale-95 transition-transform"
              >
                <i className="fa-solid fa-bars text-lg"></i>
              </button>
            </div>
          </div>
          
          {/* Mobile Settings Dropdown */}
          {showMobileSettings && (
            <div className="md:hidden mt-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">{lang === 'kh' ? 'ការកំណត់' : lang === 'vi' ? 'Cài đặt' : 'Settings'}</span>
                <button onClick={() => setShowMobileSettings(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                  <i className="fa-solid fa-times"></i>
                </button>
              </div>
              
              {/* Theme Toggle */}
              <button onClick={() => { setIsDarkMode(!isDarkMode); setShowMobileSettings(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                  <i className={`fa-solid ${isDarkMode ? 'fa-sun' : 'fa-moon'} text-indigo-600 dark:text-indigo-400`}></i>
                </div>
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{isDarkMode ? (lang === 'kh' ? 'របៀបពន្លឺ' : lang === 'vi' ? 'Sáng' : 'Light Mode') : (lang === 'kh' ? 'របៀបយប់' : lang === 'vi' ? 'Tối' : 'Dark Mode')}</span>
              </button>
              
              {/* Language Switcher */}
              <div className="space-y-1">
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 px-3 py-1">{lang === 'kh' ? 'ភាសា' : lang === 'vi' ? 'Ngôn ngữ' : 'Language'}</div>
                <button onClick={() => { setLang('en'); setShowMobileSettings(false); }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${lang === 'en' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                  <span className="text-sm font-semibold">English</span>
                  {lang === 'en' && <i className="fa-solid fa-check ml-auto text-xs"></i>}
                </button>
                <button onClick={() => { setLang('kh'); setShowMobileSettings(false); }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${lang === 'kh' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                  <span className="text-sm font-semibold">ខ្មែរ</span>
                  {lang === 'kh' && <i className="fa-solid fa-check ml-auto text-xs"></i>}
                </button>
                <button onClick={() => { setLang('vi'); setShowMobileSettings(false); }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${lang === 'vi' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                  <span className="text-sm font-semibold">Tiếng Việt</span>
                  {lang === 'vi' && <i className="fa-solid fa-check ml-auto text-xs"></i>}
                </button>
              </div>
              
              {/* Logout */}
              <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition-colors border-t border-slate-200 dark:border-slate-800 mt-2 pt-3">
                <div className="w-9 h-9 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <i className="fa-solid fa-sign-out-alt"></i>
                </div>
                <span className="text-sm font-semibold">{lang === 'kh' ? 'ចាកចេញ' : lang === 'vi' ? 'Đăng xuất' : 'Logout'}</span>
              </button>
            </div>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-8 pb-24 lg:pb-8 scroll-smooth no-scrollbar">
          {showUserDashboard ? (
            <div className="max-w-[1400px] mx-auto animate-in slide-in-from-top-4 duration-300">
              {/* Dashboard Header with Quick Actions - Hidden on mobile */}
              <div className="mb-6 md:mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="hidden lg:block">
                  <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                    {lang === 'kh' ? 'ផ្ទាំងគ្រប់គ្រង' : lang === 'vi' ? 'Bảng điều khiển của tôi' : 'My Dashboard'}
                  </h2>
                  <p className="text-slate-400 dark:text-slate-500 font-medium text-xs mt-1">{t.tagline}</p>
                </div>
                {/* Quick Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => { setSelectedType(ResearchType.ARTICLE); setShowForm(true); setShowUserDashboard(false); }}
                    className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-700 dark:hover:bg-blue-600 transition-all flex items-center gap-2 text-sm"
                  >
                    <i className="fa-solid fa-plus"></i>
                    <span>{lang === 'kh' ? 'អត្ថបទ' : lang === 'vi' ? 'Bài viết' : 'Article'}</span>
                  </button>
                  <button
                    onClick={() => { setSelectedType(ResearchType.PAPER); setShowForm(true); setShowUserDashboard(false); }}
                    className="px-4 py-2 bg-purple-600 dark:bg-purple-500 text-white rounded-xl font-semibold hover:bg-purple-700 dark:hover:bg-purple-600 transition-all flex items-center gap-2 text-sm"
                  >
                    <i className="fa-solid fa-plus"></i>
                    <span>{lang === 'kh' ? 'ឯកសារ' : lang === 'vi' ? 'Bài báo' : 'Paper'}</span>
                  </button>
                  <button
                    onClick={() => { setSelectedType(ResearchType.SNIPPET); setShowForm(true); setShowUserDashboard(false); }}
                    className="px-4 py-2 bg-green-600 dark:bg-green-500 text-white rounded-xl font-semibold hover:bg-green-700 dark:hover:bg-green-600 transition-all flex items-center gap-2 text-sm"
                  >
                    <i className="fa-solid fa-plus"></i>
                    <span>{lang === 'kh' ? 'កូដ' : lang === 'vi' ? 'Code' : 'Snippet'}</span>
                  </button>
                  <button
                    onClick={() => { setSelectedType(ResearchType.LINK); setShowForm(true); setShowUserDashboard(false); }}
                    className="px-4 py-2 bg-orange-600 dark:bg-orange-500 text-white rounded-xl font-semibold hover:bg-orange-700 dark:hover:bg-orange-600 transition-all flex items-center gap-2 text-sm"
                  >
                    <i className="fa-solid fa-plus"></i>
                    <span>{lang === 'kh' ? 'តំណ' : lang === 'vi' ? 'Link' : 'Link'}</span>
                  </button>
                </div>
              </div>

              {/* Stats Cards */}
              <div className="mb-6 md:mb-8"></div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-lg flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'kh' ? 'សរុប' : lang === 'vi' ? 'Tổng cộng' : 'Total'}
                    </p>
                    <p className="text-3xl font-black text-slate-900 dark:text-slate-100">
                      {items.length}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <i className="fa-solid fa-database text-xl text-slate-600 dark:text-slate-400"></i>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-lg flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'kh' ? 'អត្ថបទ' : lang === 'vi' ? 'Bài viết' : 'Articles'}
                    </p>
                    <p className="text-3xl font-black text-blue-600 dark:text-blue-400">
                      {items.filter(i => i.type === ResearchType.ARTICLE).length}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <i className="fa-solid fa-newspaper text-xl text-blue-600 dark:text-blue-400"></i>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-lg flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'kh' ? 'ឯកសារ' : lang === 'vi' ? 'Bài báo' : 'Papers'}
                    </p>
                    <p className="text-3xl font-black text-purple-600 dark:text-purple-400">
                      {items.filter(i => i.type === ResearchType.PAPER).length}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    <i className="fa-solid fa-book text-xl text-purple-600 dark:text-purple-400"></i>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-lg flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'kh' ? 'កូដ' : lang === 'vi' ? 'Code' : 'Snippets'}
                    </p>
                    <p className="text-3xl font-black text-green-600 dark:text-green-400">
                      {items.filter(i => i.type === ResearchType.SNIPPET).length}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <i className="fa-solid fa-code text-xl text-green-600 dark:text-green-400"></i>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-lg flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'kh' ? 'តំណភ្ជាប់' : lang === 'vi' ? 'Link' : 'Links'}
                    </p>
                    <p className="text-3xl font-black text-orange-600 dark:text-orange-400">
                      {items.filter(i => i.type === ResearchType.LINK).length}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                    <i className="fa-solid fa-link text-xl text-orange-600 dark:text-orange-400"></i>
                  </div>
                </div>
              </div>

              {/* Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Pie Chart - Distribution by Type */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg p-6">
                  <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 mb-4">
                    {lang === 'kh' ? 'ការចែកចាយតាមប្រភេទ' : lang === 'vi' ? 'Phân phối theo loại' : 'Distribution by Type'}
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: lang === 'kh' ? 'អត្ថបទ' : lang === 'vi' ? 'Bài viết' : 'Articles', value: items.filter(i => i.type === ResearchType.ARTICLE).length, color: '#3b82f6' },
                          { name: lang === 'kh' ? 'ឯកសារ' : lang === 'vi' ? 'Bài báo' : 'Papers', value: items.filter(i => i.type === ResearchType.PAPER).length, color: '#a855f7' },
                          { name: lang === 'kh' ? 'កូដ' : lang === 'vi' ? 'Code' : 'Snippets', value: items.filter(i => i.type === ResearchType.SNIPPET).length, color: '#22c55e' },
                          { name: lang === 'kh' ? 'តំណភ្ជាប់' : lang === 'vi' ? 'Link' : 'Links', value: items.filter(i => i.type === ResearchType.LINK).length, color: '#f97316' }
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { color: '#3b82f6' },
                          { color: '#a855f7' },
                          { color: '#22c55e' },
                          { color: '#f97316' }
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Bar Chart - Items per Week */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg p-6">
                  <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 mb-4">
                    {lang === 'kh' ? 'ធាតុក្នុងមួយសប្តាហ៍ចុងក្រោយ' : lang === 'vi' ? 'Mục trong tuần qua' : 'Items in Last 7 Days'}
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={(() => {
                      const last7Days = Array.from({ length: 7 }, (_, i) => {
                        const date = new Date();
                        date.setDate(date.getDate() - (6 - i));
                        return {
                          day: date.toLocaleDateString(lang === 'kh' ? 'km-KH' : lang === 'vi' ? 'vi-VN' : 'en-US', { weekday: 'short' }),
                          count: items.filter(item => {
                            const itemDate = new Date(item.createdAt);
                            return itemDate.toDateString() === date.toDateString();
                          }).length
                        };
                      });
                      return last7Days;
                    })()}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#334155' : '#e2e8f0'} />
                      <XAxis dataKey="day" stroke={isDarkMode ? '#94a3b8' : '#64748b'} />
                      <YAxis stroke={isDarkMode ? '#94a3b8' : '#64748b'} />
                      <Tooltip contentStyle={{ backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }} />
                      <Bar dataKey="count" fill="#6366f1" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Recent Items */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg p-6">
                <div className="flex flex-col gap-4 mb-4">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                    {lang === 'kh' ? 'ធាតុថ្មីៗ' : lang === 'vi' ? 'Mục gần đây' : 'Recent Items'}
                  </h3>
                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <div className="relative flex-1 md:flex-initial md:w-80">
                      <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                      <input
                        type="text"
                        value={dashboardSearchQuery}
                        onChange={(e) => setDashboardSearchQuery(e.target.value)}
                        placeholder={lang === 'kh' ? 'ស្វែងរកចំណងជើង, ស្លាក...' : lang === 'vi' ? 'Tìm tiêu đề, thẻ...' : 'Search title, tags...'}
                        className="pl-11 pr-4 py-2 w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all dark:text-slate-200"
                      />
                    </div>

                    <button
                      onClick={() => setShowDashboardFilters(!showDashboardFilters)}
                      className={`px-4 py-2 rounded-xl font-semibold flex items-center gap-2 transition-all ${
                        showDashboardFilters
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      <i className="fa-solid fa-filter"></i>
                      <span className="hidden sm:inline">{lang === 'kh' ? 'តាមរយៈ' : lang === 'vi' ? 'Lọc' : 'Filters'}</span>
                    </button>

                    {dashboardHasActiveFilters && (
                      <button
                        onClick={clearDashboardFilters}
                        className="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl hover:bg-red-200 dark:hover:bg-red-900/50 transition-all font-semibold"
                        title={lang === 'kh' ? 'សំអាត' : lang === 'vi' ? 'Xóa bộ lọc' : 'Clear'}
                      >
                        <i className="fa-solid fa-xmark"></i>
                      </button>
                    )}
                  </div>
                  </div>

                  {showDashboardFilters && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-100 dark:bg-slate-800/50">
                      <div>
                        <label className="block text-xs font-bold mb-2 text-slate-700 dark:text-slate-300">
                          {lang === 'kh' ? 'ប្រភេទ' : lang === 'vi' ? 'Loại' : 'Type'}
                        </label>
                        <select
                          value={dashboardFilterType}
                          onChange={(e) => setDashboardFilterType(e.target.value as ResearchType | 'ALL')}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500/20 outline-none dark:text-slate-200"
                        >
                          <option value="ALL">{lang === 'kh' ? 'ទាំងអស់' : lang === 'vi' ? 'Tất cả' : 'All Types'}</option>
                          <option value={ResearchType.ARTICLE}>{(t as any)[ResearchType.ARTICLE]}</option>
                          <option value={ResearchType.PAPER}>{(t as any)[ResearchType.PAPER]}</option>
                          <option value={ResearchType.SNIPPET}>{(t as any)[ResearchType.SNIPPET]}</option>
                          <option value={ResearchType.LINK}>{(t as any)[ResearchType.LINK]}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold mb-2 text-slate-700 dark:text-slate-300">
                          {lang === 'kh' ? 'ស្លាក' : lang === 'vi' ? 'Thẻ' : 'Tag'}
                        </label>
                        <select
                          value={dashboardFilterTag}
                          onChange={(e) => setDashboardFilterTag(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500/20 outline-none dark:text-slate-200"
                        >
                          <option value="ALL">{lang === 'kh' ? 'ទាំងអស់' : lang === 'vi' ? 'Tất cả' : 'All Tags'}</option>
                          {dashboardAllTags.map(tag => (
                            <option key={tag} value={tag}>#{tag}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold mb-2 text-slate-700 dark:text-slate-300">
                          {lang === 'kh' ? 'ពីថ្ងៃ' : lang === 'vi' ? 'Từ ngày' : 'From Date'}
                        </label>
                        <input
                          type="date"
                          value={dashboardDateFrom}
                          onChange={(e) => setDashboardDateFrom(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500/20 outline-none dark:text-slate-200"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold mb-2 text-slate-700 dark:text-slate-300">
                          {lang === 'kh' ? 'ដល់ថ្ងៃ' : lang === 'vi' ? 'Đến ngày' : 'To Date'}
                        </label>
                        <input
                          type="date"
                          value={dashboardDateTo}
                          onChange={(e) => setDashboardDateTo(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500/20 outline-none dark:text-slate-200"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {items.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {dashboardVisibleItems.map(item => {
                      const thumbnailImage = extractFirstImage(item.content);
                      const style = getTypeStyle(item.type);
                      
                      return (
                      <div key={item.id} className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all hover:shadow-md cursor-pointer group" onClick={() => setSelectedItem(item)}>
                        {/* Thumbnail */}
                        <div className={`w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-lg ${!thumbnailImage ? style.thumbnail : 'bg-slate-100 dark:bg-slate-800'} flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform duration-300 overflow-hidden`}>
                          {thumbnailImage ? (
                            <img 
                              src={thumbnailImage} 
                              alt={item.title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                const parent = e.currentTarget.parentElement!;
                                parent.classList.add(...style.thumbnail.split(' '));
                                const icon = document.createElement('i');
                                icon.className = `fa-solid ${style.icon} text-white text-lg sm:text-xl md:text-2xl`;
                                parent.appendChild(icon);
                              }}
                            />
                          ) : (
                            <i className={`fa-solid ${style.icon} text-white text-lg sm:text-xl md:text-2xl`}></i>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 mb-1 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{item.title}</h4>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:py-1 rounded-lg ${
                              item.type === ResearchType.ARTICLE ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                              item.type === ResearchType.PAPER ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' :
                              item.type === ResearchType.SNIPPET ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400' :
                              'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                            }`}>
                              {(t as any)[item.type]}
                            </span>
                            <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                              {new Date(item.createdAt).toLocaleDateString(lang === 'kh' ? 'km-KH' : lang === 'vi' ? 'vi-VN' : 'en-US')}
                            </span>
                          </div>
                        </div>
                        
                        {/* Action buttons - Hidden on mobile, shown on tablet+ */}
                        <div className="hidden sm:flex gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setSelectedItem(item)}
                            className="px-3 py-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors text-sm font-semibold"
                          >
                            <i className="fa-solid fa-eye"></i>
                          </button>
                          <button
                            onClick={() => {
                              setEditingItem(item);
                              setShowForm(true);
                              setShowUserDashboard(false);
                            }}
                            className="px-3 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-lg hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors text-sm font-semibold"
                          >
                            <i className="fa-solid fa-pencil"></i>
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="px-3 py-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors text-sm font-semibold"
                          >
                            <i className="fa-solid fa-trash"></i>
                          </button>
                        </div>
                        
                        {/* Mobile action indicator - tap to view */}
                        <div className="sm:hidden shrink-0">
                          <i className="fa-solid fa-chevron-right text-slate-400 text-sm"></i>
                        </div>
                      </div>
                    )})}
                  </div>
                ) : (
                  <p className="text-slate-400 dark:text-slate-500 text-center py-8">{t.noResults}</p>
                )}

                {items.length > 0 && dashboardVisibleItems.length === 0 && dashboardHasActiveFilters && (
                  <p className="text-slate-400 dark:text-slate-500 text-center py-8">{t.noResults}</p>
                )}

                {/* Pagination Controls */}
                {dashboardTotalPages > 1 && (
                  <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
                    <button
                      onClick={() => setDashboardCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={dashboardCurrentPage === 1}
                      className={`px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${
                        dashboardCurrentPage === 1
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      <i className="fa-solid fa-chevron-left"></i>
                      <span className="hidden sm:inline">{lang === 'kh' ? 'មុន' : lang === 'vi' ? 'Trước' : 'Previous'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {Array.from({ length: dashboardTotalPages }, (_, i) => i + 1).map(page => (
                        <button
                          key={page}
                          onClick={() => setDashboardCurrentPage(page)}
                          className={`w-10 h-10 rounded-lg font-bold transition-all ${
                            dashboardCurrentPage === page
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setDashboardCurrentPage(prev => Math.min(dashboardTotalPages, prev + 1))}
                      disabled={dashboardCurrentPage === dashboardTotalPages}
                      className={`px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${
                        dashboardCurrentPage === dashboardTotalPages
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      <span className="hidden sm:inline">{lang === 'kh' ? 'បន្ទាប់' : lang === 'vi' ? 'Tiếp theo' : 'Next'}</span>
                      <i className="fa-solid fa-chevron-right"></i>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : showTrash ? (
            <div className="max-w-[1400px] mx-auto animate-in slide-in-from-top-4 duration-300">
              <div className="mb-6 md:mb-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                  {/* Trash title - Hidden on mobile */}
                  <div className="hidden lg:block">
                    <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-3">
                      <i className="fa-solid fa-trash text-red-600 dark:text-red-400"></i>
                      {(t as any).trash}
                    </h2>
                    <p className="text-slate-400 dark:text-slate-500 font-medium text-xs mt-1">
                      {filteredTrashItems.length} / {trashedItems.length} {lang === 'kh' ? 'ធាតុ' : lang === 'vi' ? 'mục' : 'items'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {filteredTrashItems.length > 0 && (
                      <>
                        <label className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
                          <input
                            type="checkbox"
                            checked={selectedTrashItems.size === filteredTrashItems.length && filteredTrashItems.length > 0}
                            onChange={handleSelectAllTrash}
                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
                          />
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 hidden sm:inline">
                            {lang === 'kh' ? 'ជ្រើសរើសទាំងអស់' : lang === 'vi' ? 'Chọn tất cả' : 'Select All'}
                          </span>
                        </label>
                        {selectedTrashItems.size > 0 && (
                          <button
                            onClick={handleDeleteSelected}
                            className="px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all font-semibold flex items-center gap-2"
                          >
                            <i className="fa-solid fa-trash"></i>
                            <span className="hidden sm:inline">
                              {lang === 'kh' ? `លុប ${selectedTrashItems.size}` : lang === 'vi' ? `Xóa ${selectedTrashItems.size}` : `Delete ${selectedTrashItems.size}`}
                            </span>
                          </button>
                        )}
                      </>
                    )}
                    <div className="relative flex-1 md:flex-initial">
                      <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                      <input
                        type="text"
                        value={trashSearchQuery}
                        onChange={(e) => setTrashSearchQuery(e.target.value)}
                        placeholder={lang === 'kh' ? 'ស្វែងរកចំណងជើង, ស្លាក...' : lang === 'vi' ? 'Tìm tiêu đề, thẻ...' : 'Search title, tags...'}
                        className={`pl-11 pr-4 py-2 w-full md:w-80 ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200'} border rounded-xl focus:ring-2 focus:ring-red-500/20 outline-none transition-all`}
                      />
                    </div>
                    <button
                      onClick={() => setShowTrashFilters(!showTrashFilters)}
                      className={`px-4 py-2 rounded-xl font-semibold flex items-center gap-2 transition-all ${
                        showTrashFilters 
                          ? 'bg-red-600 text-white' 
                          : isDarkMode ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      <i className="fa-solid fa-filter"></i>
                      <span className="hidden sm:inline">{lang === 'kh' ? 'តាមរយៈ' : lang === 'vi' ? 'Lọc' : 'Filters'}</span>
                    </button>
                    {trashHasActiveFilters && (
                      <button
                        onClick={clearTrashFilters}
                        className="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl hover:bg-red-200 dark:hover:bg-red-900/50 transition-all font-semibold"
                        title={lang === 'kh' ? 'សម្អាត' : lang === 'vi' ? 'Xóa bộ lọc' : 'Clear'}
                      >
                        <i className="fa-solid fa-xmark"></i>
                      </button>
                    )}
                  </div>
                </div>

                {/* Advanced Filters */}
                {showTrashFilters && (
                  <div className={`grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl mb-4 ${isDarkMode ? 'bg-slate-800/50' : 'bg-slate-100'}`}>
                    <div>
                      <label className={`block text-xs font-bold mb-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        {lang === 'kh' ? 'ប្រភេទ' : lang === 'vi' ? 'Loại' : 'Type'}
                      </label>
                      <select
                        value={trashFilterType}
                        onChange={(e) => setTrashFilterType(e.target.value as ResearchType | 'ALL')}
                        className={`w-full px-3 py-2 rounded-lg ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200'} border focus:ring-2 focus:ring-red-500/20 outline-none`}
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
                        value={trashFilterTag}
                        onChange={(e) => setTrashFilterTag(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200'} border focus:ring-2 focus:ring-red-500/20 outline-none`}
                      >
                        <option value="ALL">{lang === 'kh' ? 'ទាំងអស់' : lang === 'vi' ? 'Tất cả' : 'All Tags'}</option>
                        {trashAllTags.map(tag => (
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
                        value={trashDateFrom}
                        onChange={(e) => setTrashDateFrom(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200'} border focus:ring-2 focus:ring-red-500/20 outline-none`}
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-xs font-bold mb-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        {lang === 'kh' ? 'ដល់ថ្ងៃ' : lang === 'vi' ? 'Đến ngày' : 'To Date'}
                      </label>
                      <input
                        type="date"
                        value={trashDateTo}
                        onChange={(e) => setTrashDateTo(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200'} border focus:ring-2 focus:ring-red-500/20 outline-none`}
                      />
                    </div>
                  </div>
                )}

                {/* Filter Summary */}
                {trashHasActiveFilters && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {trashSearchQuery && (
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-red-900/30 text-red-400' : 'bg-red-100 text-red-700'}`}>
                        {lang === 'kh' ? 'ស្វែងរក' : lang === 'vi' ? 'Tìm kiếm' : 'Search'}: "{trashSearchQuery}"
                      </span>
                    )}
                    {trashFilterType !== 'ALL' && (
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                        {(t as any)[trashFilterType]}
                      </span>
                    )}
                    {trashFilterTag !== 'ALL' && (
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-green-900/30 text-green-400' : 'bg-green-100 text-green-700'}`}>
                        #{trashFilterTag}
                      </span>
                    )}
                    {trashDateFrom && (
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                        {lang === 'kh' ? 'ពី' : lang === 'vi' ? 'Từ' : 'From'}: {trashDateFrom}
                      </span>
                    )}
                    {trashDateTo && (
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${isDarkMode ? 'bg-orange-900/30 text-orange-400' : 'bg-orange-100 text-orange-700'}`}>
                        {lang === 'kh' ? 'ដល់' : lang === 'vi' ? 'Đến' : 'To'}: {trashDateTo}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {filteredTrashItems.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 p-12 md:p-24 text-center shadow-sm">
                  <div className="w-20 h-20 md:w-24 md:h-24 bg-slate-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-6 md:mb-8">
                    <i className="fa-solid fa-trash text-3xl md:text-4xl text-slate-300 dark:text-slate-700"></i>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-200 mb-3">
                    {trashHasActiveFilters ? (lang === 'kh' ? 'រកមិនឃើញលទ្ធផល' : lang === 'vi' ? 'Không tìm thấy kết quả' : 'No results found') : (t as any).emptyTrash}
                  </h3>
                </div>
              ) : (
                <div className="flex flex-col gap-4 md:gap-5">
                  {filteredTrashItems.map(item => (
                    <div key={item.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                      <div className="flex items-start gap-4">
                        <label className="flex items-center pt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedTrashItems.has(item.id)}
                            onChange={() => handleToggleTrashItem(item.id)}
                            className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </label>
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">{item.title}</h3>
                          <div className="flex items-center gap-2 mb-3">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                              item.type === ResearchType.ARTICLE ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                              item.type === ResearchType.PAPER ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                              item.type === ResearchType.SNIPPET ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                              'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                            }`}>
                              {(t as any)[item.type]}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {new Date(item.createdAt).toLocaleDateString(lang === 'kh' ? 'km-KH' : lang === 'vi' ? 'vi-VN' : 'en-US')}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{item.summary || item.content.substring(0, 150)}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRestoreItem(item.id)}
                            className="px-4 py-2 bg-green-600 dark:bg-green-500 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 transition-colors text-sm font-semibold flex items-center gap-2"
                          >
                            <i className="fa-solid fa-rotate-left"></i>
                            <span className="hidden sm:inline">{(t as any).restore}</span>
                          </button>
                          <button
                            onClick={() => handlePermanentDelete(item.id)}
                            className="px-4 py-2 bg-red-600 dark:bg-red-500 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-600 transition-colors text-sm font-semibold flex items-center gap-2"
                          >
                            <i className="fa-solid fa-trash"></i>
                            <span className="hidden sm:inline">{(t as any).permanentDelete}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {showForm && <div className="max-w-[1400px] mx-auto mb-8 md:mb-12 animate-in slide-in-from-top-4 duration-300"><ResearchForm onAdd={handleAddItem} onUpdate={handleUpdateItem} lang={lang} editingItem={editingItem} onCancelEdit={() => { setEditingItem(null); setShowForm(false); }} /></div>}
              <div className="max-w-[1400px] mx-auto">
                {/* Title - Hidden on mobile since it's in the header */}
                <div className="mb-4 sm:mb-6 hidden lg:block">
                  <h2 className="text-base sm:text-lg md:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight mb-2 sm:mb-3">{selectedType === 'ALL' ? t.everything : (t as any)[selectedType]}</h2>
                  <p className="text-slate-400 dark:text-slate-500 font-medium text-xs">{t.tagline}</p>
                </div>
                
                <div className="mb-4 sm:mb-6">
                  <div className="relative">
                    <i className="fa-solid fa-magnifying-glass absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                    <input 
                      type="text" 
                      placeholder={t.searchPlaceholder} 
                      value={searchQuery} 
                      onChange={(e) => setSearchQuery(e.target.value)} 
                      className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl sm:rounded-2xl py-2.5 sm:py-3 pl-9 sm:pl-12 pr-12 sm:pr-14 focus:ring-2 focus:ring-indigo-500/20 text-sm outline-none transition-all dark:text-slate-200" 
                    />
                    <button
                      onClick={() => setShowMainFilters(!showMainFilters)}
                      className={`absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center transition-all active:scale-95 ${
                        showMainFilters
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700'
                      }`}
                      title={lang === 'kh' ? 'តម្រង' : lang === 'vi' ? 'Lọc' : 'Filters'}
                    >
                      <i className="fa-solid fa-filter text-sm"></i>
                      {mainHasActiveFilters && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-slate-950"></span>
                      )}
                    </button>
                  </div>
                  
                  {mainHasActiveFilters && (
                    <button
                      onClick={clearMainFilters}
                      className="mt-2 px-3 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl hover:bg-red-200 dark:hover:bg-red-900/50 transition-all font-semibold text-xs sm:text-sm flex items-center gap-2 w-full sm:w-auto justify-center"
                    >
                      <i className="fa-solid fa-xmark"></i>
                      <span>{t.clearFilters}</span>
                    </button>
                  )}
                </div>

                {showMainFilters && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 mb-6 rounded-2xl bg-slate-100 dark:bg-slate-800/50 animate-in slide-in-from-top-2 duration-200">
                    <div>
                      <label className="block text-xs font-bold mb-2 text-slate-700 dark:text-slate-300">
                        {lang === 'kh' ? 'ស្លាក' : lang === 'vi' ? 'Thẻ' : 'Tag'}
                      </label>
                      <select
                        value={mainFilterTag}
                        onChange={(e) => setMainFilterTag(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500/20 outline-none dark:text-slate-200"
                      >
                        <option value="ALL">{lang === 'kh' ? 'ស្លាកទាំងអស់' : lang === 'vi' ? 'Tất cả thẻ' : 'All Tags'}</option>
                        {mainAllTags.map(tag => (
                          <option key={tag} value={tag}>{tag}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-2 text-slate-700 dark:text-slate-300">
                        {lang === 'kh' ? 'ពីថ្ងៃ' : lang === 'vi' ? 'Từ ngày' : 'From Date'}
                      </label>
                      <input
                        type="date"
                        value={mainDateFrom}
                        onChange={(e) => setMainDateFrom(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500/20 outline-none dark:text-slate-200"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-2 text-slate-700 dark:text-slate-300">
                        {lang === 'kh' ? 'ដល់ថ្ងៃ' : lang === 'vi' ? 'Đến ngày' : 'To Date'}
                      </label>
                      <input
                        type="date"
                        value={mainDateTo}
                        onChange={(e) => setMainDateTo(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500/20 outline-none dark:text-slate-200"
                      />
                    </div>
                  </div>
                )}

                {mainHasActiveFilters && (
                  <div className="flex flex-wrap items-center gap-2 mb-6 p-4 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {lang === 'kh' ? 'តម្រងសកម្ម' : lang === 'vi' ? 'Bộ lọc đang hoạt động' : 'Active Filters'}:
                    </span>
                    {mainFilterTag !== 'ALL' && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                        #{mainFilterTag}
                      </span>
                    )}
                    {mainDateFrom && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400">
                        {lang === 'kh' ? 'ពី' : lang === 'vi' ? 'Từ' : 'From'}: {mainDateFrom}
                      </span>
                    )}
                    {mainDateTo && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400">
                        {lang === 'kh' ? 'ដល់' : lang === 'vi' ? 'Đến' : 'To'}: {mainDateTo}
                      </span>
                    )}
                  </div>
                )}
                
                {loadError && (
                  <div className="mb-4 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-200 border border-red-100 dark:border-red-800 rounded-xl px-4 py-3 text-sm font-semibold">
                    {loadError}
                  </div>
                )}
                {isLoading ? (
                  <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 p-12 md:p-24 text-center shadow-sm">
                    <div className="w-20 h-20 md:w-24 md:h-24 bg-indigo-50 dark:bg-indigo-950 rounded-full flex items-center justify-center mx-auto mb-6 md:mb-8"><i className="fa-solid fa-arrows-rotate text-3xl md:text-4xl text-indigo-300 animate-spin"></i></div>
                    <h3 className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-200 mb-3">Loading research...</h3>
                    <p className="text-slate-400 dark:text-slate-500 text-sm md:text-lg">Fetching data from the server.</p>
                  </div>
                ) : filteredItems.length > 0 ? (
                  <div className="flex flex-col gap-4 md:gap-5">
                    {filteredItems.map(item => <ResearchCard key={item.id} item={item} onDelete={handleDeleteItem} onSelect={setSelectedItem} lang={lang} />)}
                  </div>
                ) : (
                  <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 p-12 md:p-24 text-center shadow-sm">
                    <div className="w-20 h-20 md:w-24 md:h-24 bg-indigo-50 dark:bg-indigo-950 rounded-full flex items-center justify-center mx-auto mb-6 md:mb-8"><i className="fa-solid fa-cloud-moon text-3xl md:text-4xl text-indigo-200"></i></div>
                    <h3 className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-200 mb-3">{t.noResults}</h3>
                    <p className="text-slate-400 dark:text-slate-500 text-sm md:text-lg">{t.noResultsSub}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
      
      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 z-40 safe-area-inset-bottom">
        <div className="flex items-center justify-around px-2 py-2 pb-safe">
          <button
            onClick={() => {
              setShowUserDashboard(true);
              setShowForm(false);
              setEditingItem(null);
              setShowTrash(false);
              setSelectedType('ALL');
            }}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all min-w-[64px] ${
              showUserDashboard
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <i className="fa-solid fa-house text-xl"></i>
            <span className="text-[10px] font-bold">{lang === 'kh' ? 'ដើម' : lang === 'vi' ? 'Trang chủ' : 'Home'}</span>
          </button>
          
          <button
            onClick={() => {
              setSelectedType('ALL');
              setShowUserDashboard(false);
              setShowForm(false);
              setEditingItem(null);
              setShowTrash(false);
            }}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all min-w-[64px] ${
              !showUserDashboard && !showTrash && selectedType === 'ALL'
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <i className="fa-solid fa-layer-group text-xl"></i>
            <span className="text-[10px] font-bold">{lang === 'kh' ? 'ទាំងអស់' : lang === 'vi' ? 'Tất cả' : 'All'}</span>
          </button>
          
          <button
            onClick={() => {
              setShowForm(true);
              setShowUserDashboard(false);
              setEditingItem(null);
              setShowTrash(false);
            }}
            className="flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all min-w-[64px] text-slate-500 dark:text-slate-400"
          >
            <div className="w-12 h-12 -mt-6 bg-indigo-600 dark:bg-indigo-500 rounded-full flex items-center justify-center shadow-lg">
              <i className="fa-solid fa-plus text-white text-xl"></i>
            </div>
            <span className="text-[10px] font-bold mt-1">{lang === 'kh' ? 'បន្ថែម' : lang === 'vi' ? 'Thêm' : 'Add'}</span>
          </button>
          
          <button
            onClick={() => {
              setShowTrash(true);
              setShowUserDashboard(false);
              setShowForm(false);
              setEditingItem(null);
            }}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all min-w-[64px] relative ${
              showTrash
                ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <i className="fa-solid fa-trash text-xl"></i>
            {trashedItems.length > 0 && (
              <span className="absolute top-1 right-2 w-4 h-4 bg-red-600 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                {trashedItems.length > 9 ? '9+' : trashedItems.length}
              </span>
            )}
            <span className="text-[10px] font-bold">{lang === 'kh' ? 'ធុង' : lang === 'vi' ? 'Rác' : 'Trash'}</span>
          </button>
          
          <button
            onClick={() => setShowProfile(true)}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all min-w-[64px] ${
              showProfile
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center overflow-hidden">
              {user?.profile_image ? (
                <img src={user.profile_image} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[10px] font-bold text-white">{user?.email?.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <span className="text-[10px] font-bold">{lang === 'kh' ? 'ប្រវត្តិ' : lang === 'vi' ? 'Hồ sơ' : 'Profile'}</span>
          </button>
        </div>
      </nav>

      {/* Welcome Popup */}
      {showWelcome && user && (
        <WelcomePopup
          user={user}
          isDarkMode={isDarkMode}
          lang={lang}
          onClose={hideWelcome}
        />
      )}
    </div>
  );
};

export default App;
