
import React, { useState } from 'react';
import { ResearchItem, ResearchType } from '../types';
import { Language, translations } from '../translations';

interface ResearchCardProps {
  item: ResearchItem;
  onDelete: (id: string) => void;
  onSelect: (item: ResearchItem) => void;
  lang: Language;
}

export const ResearchCard: React.FC<ResearchCardProps> = ({ item, onDelete, onSelect, lang }) => {
  const t = translations[lang];
  const [showMenu, setShowMenu] = useState(false);
  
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

  const getTypeStyle = (type: ResearchType) => {
    switch (type) {
      case ResearchType.PAPER: return { bg: 'bg-indigo-50 dark:bg-indigo-900/30', text: 'text-indigo-600 dark:text-indigo-400', icon: 'fa-book-open', accent: 'border-l-indigo-500', thumbnail: 'bg-gradient-to-br from-indigo-400 to-indigo-600' };
      case ResearchType.ARTICLE: return { bg: 'bg-emerald-50 dark:bg-emerald-900/30', text: 'text-emerald-600 dark:text-emerald-400', icon: 'fa-newspaper', accent: 'border-l-emerald-500', thumbnail: 'bg-gradient-to-br from-emerald-400 to-emerald-600' };
      case ResearchType.LINK: return { bg: 'bg-blue-50 dark:bg-blue-900/30', text: 'text-blue-600 dark:text-blue-400', icon: 'fa-link', accent: 'border-l-blue-500', thumbnail: 'bg-gradient-to-br from-blue-400 to-blue-600' };
      case ResearchType.SNIPPET: return { bg: 'bg-slate-50 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400', icon: 'fa-code', accent: 'border-l-slate-400', thumbnail: 'bg-gradient-to-br from-slate-400 to-slate-600' };
      default: return { bg: 'bg-slate-50 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400', icon: 'fa-note-sticky', accent: 'border-l-slate-300', thumbnail: 'bg-gradient-to-br from-slate-400 to-slate-600' };
    }
  };

  const style = getTypeStyle(item.type);
  const thumbnailImage = extractFirstImage(item.content);

  return (
    <div 
      className={`bg-white dark:bg-slate-900 rounded-xl border-2 border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-indigo-300 dark:hover:border-indigo-500 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer p-3 sm:p-4 w-full flex gap-3 sm:gap-4 animate-immersive relative`}
      onClick={() => onSelect(item)}
    >
      {/* Thumbnail */}
      <div className={`w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-lg ${!thumbnailImage ? style.thumbnail : 'bg-slate-100 dark:bg-slate-800'} flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform duration-300 overflow-hidden`}>
        {thumbnailImage ? (
          <img 
            src={thumbnailImage} 
            alt={item.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              // Fallback to icon if image fails to load
              e.currentTarget.style.display = 'none';
              e.currentTarget.parentElement!.classList.add(...style.thumbnail.split(' '));
              const icon = document.createElement('i');
              icon.className = `fa-solid ${style.icon} text-white text-xl sm:text-2xl md:text-3xl`;
              e.currentTarget.parentElement!.appendChild(icon);
            }}
          />
        ) : (
          <i className={`fa-solid ${style.icon} text-white text-xl sm:text-2xl md:text-3xl`}></i>
        )}
      </div>

      <div className="flex flex-col gap-1.5 sm:gap-2 flex-1 min-w-0">
        <div className="flex justify-between items-start gap-2 sm:gap-3">
          <div className="flex flex-col gap-1 sm:gap-1.5 flex-1 min-w-0">
            <div className="flex items-center gap-2 sm:gap-3">
              <span className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[8px] sm:text-[9px] font-black tracking-widest uppercase flex items-center gap-1 sm:gap-1.5 ${style.bg} ${style.text}`}>
                <i className={`fa-solid ${style.icon} text-[8px] sm:text-[9px]`}></i>
                {(t as any)[item.type]}
              </span>
            </div>
            
            <h3 className="text-sm sm:text-base md:text-lg font-bold text-slate-800 dark:text-slate-200 leading-tight sm:leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2" title={item.title}>
              {item.title}
            </h3>
          </div>

          {/* Three-dot menu button */}
          <div className="relative shrink-0">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95"
            >
              <i className="fa-solid fa-ellipsis-vertical text-base sm:text-lg"></i>
            </button>
            
            {/* Dropdown menu */}
            {showMenu && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                  }}
                ></div>
                <div className="absolute right-0 top-full mt-1 w-40 sm:w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-20 py-1 animate-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenu(false);
                      onSelect(item);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    <i className="fa-solid fa-eye w-4 text-indigo-600 dark:text-indigo-400"></i>
                    <span>{lang === 'kh' ? 'មើល' : lang === 'vi' ? 'Xem' : 'View'}</span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenu(false);
                      onDelete(item.id);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <i className="fa-solid fa-trash w-4"></i>
                    <span>{lang === 'kh' ? 'លុប' : lang === 'vi' ? 'Xóa' : 'Delete'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        
        <div className="pt-1.5 sm:pt-2 border-t border-slate-100 dark:border-slate-800/50 flex items-center justify-between">
          <span className="text-[9px] sm:text-[10px] md:text-xs text-slate-400 dark:text-slate-500 font-semibold">
            {new Date(item.createdAt).toLocaleDateString(lang === 'kh' ? 'km-KH' : 'en-US')}
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-slate-600 group-hover:text-indigo-500 transition-colors hidden xs:inline">{(t as any).viewDetails}</span>
            <i className="fa-solid fa-arrow-right text-[10px] sm:text-xs text-indigo-400 dark:text-indigo-600 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0"></i>
          </div>
        </div>
      </div>
    </div>
  );
};
