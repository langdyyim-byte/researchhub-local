
import React, { useState, useRef, useEffect } from 'react';
import { ResearchType, ResearchItem } from '../types';
import { analyzeResearchLocally } from '../researchService';
import { translations, Language } from '../translations';
import MDEditor from '@uiw/react-md-editor';

interface ResearchFormProps {
  onAdd: (item: ResearchItem) => Promise<void>;
  onUpdate?: (id: string, item: Omit<ResearchItem, 'id' | 'createdAt'>) => Promise<void>;
  lang: Language;
  editingItem?: ResearchItem | null;
  onCancelEdit?: () => void;
}

export const ResearchForm: React.FC<ResearchFormProps> = ({ onAdd, onUpdate, lang, editingItem, onCancelEdit }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    title: editingItem?.title || '',
    content: editingItem?.content || '',
    url: editingItem?.url || '',
    type: editingItem?.type || ResearchType.ARTICLE
  });

  const t = translations[lang];
  const isEditing = !!editingItem;

  // Update form data when editingItem changes
  useEffect(() => {
    if (editingItem) {
      setFormData({
        title: editingItem.title,
        content: editingItem.content,
        url: editingItem.url || '',
        type: editingItem.type
      });
      setImages([]);
    } else {
      setFormData({
        title: '',
        content: '',
        url: '',
        type: ResearchType.ARTICLE
      });
    }
  }, [editingItem]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.content.trim()) return;

    setIsProcessing(true);

    try {
      // Analyze the content BEFORE injecting giant base64 strings
      // This ensures the summary and tags are based on actual text, not image code
      const insights = analyzeResearchLocally(formData.content, formData.title);

      // Process content to replace placeholders with actual Base64 data for storage
      let finalContent = formData.content;
      images.forEach((base64, index) => {
        const placeholder = `![image](IMG_${index + 1})`;
        finalContent = finalContent.replace(placeholder, `![image](${base64})`);
      });
      
      if (isEditing && editingItem && onUpdate) {
        // Update existing item
        await onUpdate(editingItem.id, {
          title: formData.title || 'Untitled',
          content: finalContent,
          url: formData.url,
          type: formData.type,
          tags: insights.tags,
          summary: insights.summary
        });
      } else {
        // Create new item
        const newItem: ResearchItem = {
          id: crypto.randomUUID(),
          title: formData.title || insights.suggestedTitle || 'Untitled',
          content: finalContent,
          url: formData.url,
          type: formData.type,
          tags: insights.tags,
          summary: insights.summary,
          createdAt: Date.now()
        };

        await onAdd(newItem);
      }

      setFormData({ title: '', content: '', url: '', type: ResearchType.ARTICLE });
      setImages([]);
      onCancelEdit?.();
    } catch (error) {
      console.error(error);
      alert('Failed to save research. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert(t.imageSizeWarning);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      const newImages = [...images, base64];
      const imageIndex = newImages.length;
      setImages(newImages);
      
      // Insert a clean placeholder instead of the massive Base64
      const placeholder = `\n![image](IMG_${imageIndex})\n`;
      setFormData(prev => ({
        ...prev,
        content: prev.content + placeholder
      }));
    };
    reader.readAsDataURL(file);
    
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    const placeholder = `![image](IMG_${index + 1})`;
    setImages(prev => prev.filter((_, i) => i !== index));
    setFormData(prev => ({
      ...prev,
      content: prev.content.replace(placeholder, '')
    }));
  };

  const labelClass = `block font-bold text-slate-400 dark:text-slate-500 uppercase mb-2 ${lang === 'kh' ? 'text-sm tracking-normal' : 'text-[11px] tracking-widest'}`;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-black/20 border border-slate-100 dark:border-slate-800 overflow-hidden">
      <div className="p-4 sm:p-6 md:p-8">
        <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6 md:mb-8">
          <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${isEditing ? 'bg-amber-600 dark:bg-amber-500' : 'bg-indigo-600 dark:bg-indigo-500'} flex items-center justify-center text-white shrink-0`}>
            <i className={`fa-solid ${isEditing ? 'fa-pencil' : 'fa-plus'} text-base sm:text-lg`}></i>
          </div>
          <div>
            <h2 className="text-base sm:text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100">
              {isEditing ? (t as any).editResearch : t.expandLibrary}
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-[10px] sm:text-xs">
              {isEditing ? 'កែប្រែលម្អិតលម្អិតខាងក្រោម' : t.expandSub}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5 md:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 md:gap-6">
            <div className="md:col-span-8">
              <label className={labelClass}>{t.findingTitle}</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 md:py-3.5 focus:ring-2 focus:ring-indigo-500/20 dark:focus:ring-indigo-500/10 focus:bg-white dark:focus:bg-slate-950 transition-all outline-none text-sm sm:text-base dark:text-slate-200"
              />
            </div>
            <div className="md:col-span-4">
              <label className={labelClass}>{t.category}</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as ResearchType })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 md:py-3.5 focus:ring-2 focus:ring-indigo-500/20 dark:focus:ring-indigo-500/10 outline-none text-sm sm:text-base font-bold text-slate-700 dark:text-slate-300"
              >
                {Object.values(ResearchType).map(type => (
                  <option key={type} value={type} className="dark:bg-slate-900">{(t as any)[type]}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>{t.sourceLink}</label>
            <input
              type="url"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              placeholder="https://..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 md:py-3.5 focus:ring-2 focus:ring-indigo-500/20 dark:focus:ring-indigo-500/10 text-sm sm:text-base outline-none transition-all dark:text-slate-200"
            />
          </div>

          <div>
            <div className="flex justify-between items-end mb-2">
              <label className={labelClass + " !mb-0"}>{t.contentNotes}</label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[10px] sm:text-xs font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 sm:px-3 py-1.5 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors flex items-center gap-1 sm:gap-2"
              >
                <i className="fa-solid fa-image text-xs"></i>
                <span className="hidden xs:inline">{t.insertImage}</span>
                <span className="xs:hidden">Img</span>
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                className="hidden" 
                accept="image/*"
              />
            </div>
            <div className="markdown-editor-wrapper rounded-xl overflow-hidden border border-slate-100 dark:border-slate-800" data-color-mode="auto">
              <MDEditor
                value={formData.content}
                onChange={(value) => setFormData({ ...formData, content: value || '' })}
                preview="edit"
                height={300}
                visibleDragbar={false}
                className="research-md-editor"
              />
            </div>
            
            {/* Image Preview Gallery */}
            {images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 animate-in fade-in duration-300">
                {images.map((img, idx) => (
                  <div key={idx} className="relative group">
                    <img src={img} className="w-full h-20 object-cover rounded-xl border border-slate-100 dark:border-slate-800" alt="" />
                    <div className="absolute top-1 right-1 flex gap-1">
                       <button 
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                       >
                        <i className="fa-solid fa-xmark"></i>
                      </button>
                    </div>
                    <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[8px] px-1.5 py-0.5 rounded font-black">
                      IMG_{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0 pt-4 sm:pt-6 border-t border-slate-50 dark:border-slate-800">
            <p className={`text-slate-400 dark:text-slate-600 flex items-center gap-2 ${lang === 'kh' ? 'text-xs' : 'text-[10px] sm:text-[11px]'} order-2 sm:order-1`}>
              <i className="fa-solid fa-lock text-slate-300 dark:text-slate-700"></i>
              <span className="hidden sm:inline">{t.footerText}</span>
              <span className="sm:hidden">Local • Free</span>
            </p>
            <div className="flex gap-2 sm:gap-3 order-1 sm:order-2">
              {isEditing && (
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="flex-1 sm:flex-none bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-slate-100 font-bold py-2.5 sm:py-3 md:py-3.5 px-6 sm:px-8 rounded-xl sm:rounded-2xl transition-all active:scale-95 text-sm sm:text-base"
                >
                  {(t as any).cancelBtn}
                </button>
              )}
              <button
                disabled={isProcessing}
                className={`flex-1 sm:flex-none bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-bold py-2.5 sm:py-3 md:py-3.5 px-6 sm:px-8 md:px-10 rounded-xl sm:rounded-2xl shadow-lg dark:shadow-indigo-950/20 transition-all flex items-center justify-center gap-2 active:scale-95 text-sm sm:text-base ${isProcessing ? 'opacity-50' : ''}`}
              >
                {isProcessing ? t.saving : isEditing ? (t as any).updateBtn : t.archiveBtn}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
