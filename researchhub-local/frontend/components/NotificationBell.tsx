import React, { useState, useEffect, useRef } from 'react';
import { Notification } from '../types';
import { fetchNotifications, fetchUnreadCount, markAsRead, markAllAsRead, deleteNotification, deleteAllNotifications } from '../notificationService';
import { translations } from '../translations';

// ប្រភេទ Props សម្រាប់កោម្ពូន័នជួងក្រាបការជូនដំណឹង - Props interface for notification bell component
interface NotificationBellProps {
  isDarkMode: boolean;    // របៀបពំព្រូនត់ខ្មៅឬប្រឡុកស - Dark mode or light mode
  lang: 'en' | 'kh' | 'vi';  // ភាសាប្រើប្រាស់ - Language
  onNavigate?: (type: string, relatedId?: string | null) => void; // ចុចក្រោយទៅកន្លែងដែលទាក់ទង - Navigate to related page
}

// កោម្ពូន័នជួងក្រាបការជូនដំណឹង - Notification bell component
export const NotificationBell: React.FC<NotificationBellProps> = ({ isDarkMode, lang, onNavigate }) => {
  // ស្ថានភាពសម្រាប់ការជូនដំណឹង - State for notifications
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);      // ចំនួនមិនទាន់អាន - Unread count
  const [isOpen, setIsOpen] = useState(false);             // បើក/បិទបាត់ចុះ - Open/closed dropdown
  const [isLoading, setIsLoading] = useState(false);       // កំពុងដំណើរការ - Loading state
  const [showAll, setShowAll] = useState(false);           // បង្ហាញទាំងអស់ឬត្រឹមតែ 2 - Show all or only 2
  const dropdownRef = useRef<HTMLDivElement>(null);       // សម្រាប់ដាក់បាត់ចុះ - For closing dropdown

  const t = translations[lang];

  // ទទួលបានការជូនដំណឹង - Load notifications
  const loadNotifications = async () => {
    try {
      setIsLoading(true);
      // ទទួលការជូនដំណឹង និងចំនួនមិនទាន់អានក្នុងពេលតេមួយ - Fetch notifications and unread count at the same time
      const [notifs, count] = await Promise.all([
        fetchNotifications(),
        fetchUnreadCount()
      ]);
      setNotifications(notifs);
      setUnreadCount(count);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // ដំណើរការពេលកោម្ពូន័នត្រូវបានទទួល - Run when component loads
  useEffect(() => {
    loadNotifications();
    
    // ពិនិត្យការជូនដំណឹងថ្មីរៀរាល់ 10 វិនាទី - Poll for new notifications every 10 seconds
    const interval = setInterval(() => {
      fetchUnreadCount().then(setUnreadCount).catch(console.error);
    }, 10000);

    return () => clearInterval(interval); // សម្អាតពេលកោម្ពូន័នត្រូវបានទាកចេញ - Cleanup on unmount
  }, []);

  // បិទបាត់ចុះនៅពេលចុចដៅអោយអស់ពី - Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // បើក/បិទបាត់ចុះ - Toggle dropdown open/close
  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      loadNotifications(); // ទទួលការជូនដំណឹងនៅពេលបើក - Reload when opening
      setShowAll(false); // Reset to show only 2 items when reopening
    }
  };

  // សម្គាល់ការជូនដំណឹងមួយថាបានអាន - Mark one notification as read
  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markAsRead(notificationId);
      // ធ្វើបច្ចុប្បន្នភាពការជូនដំណឹងនៅក្នុងបទ្ទាល - Update notification locally
      setNotifications(notifications.map(n => 
        n.id === notificationId ? { ...n, isRead: true } : n
      ));
      setUnreadCount(Math.max(0, unreadCount - 1)); // កំណត់ចំនួនមិនទាន់អាន - Decrease unread count
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  // ចុចក្រោយពេលចុចឡើយការជូនដំណឹង - Handle notification click
  const handleNotificationClick = async (notification: Notification) => {
    // សម្គាល់ថាបានអាន - Mark as read
    if (!notification.isRead) {
      await handleMarkAsRead(notification.id);
    }
    
    // ទៅទំព៍រដែលទាក់ទង - Navigate if handler is provided
    if (onNavigate) {
      onNavigate(notification.type, notification.relatedId);
      setIsOpen(false); // បិទបាត់ចុះបន្ទាប់ពីទៅទំព៍រ - Close after navigating
    }
  };

  // សម្គាល់ការជូនដំណឹងទាំងអស់ថាបានអាន - Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };
  // លុបការជូនដំណឹងមួយ - Delete a single notification
  const handleDeleteNotification = async (notificationId: string, event: React.MouseEvent) => {
    event.stopPropagation(); // បម្រាមមិនឱ្យបើកការជូនដំណឹង - Prevent opening notification
    try {
      await deleteNotification(notificationId);
      // លុបការជូនដំណឹងពីបទ្ទាល - Remove notification from list
      setNotifications(notifications.filter(n => n.id !== notificationId));
      // កំណត់ចំនួនមិនទាន់អានប្រសិនបើមិនទាន់អាន - Decrease unread count if not read
      const notification = notifications.find(n => n.id === notificationId);
      if (notification && !notification.isRead) {
        setUnreadCount(Math.max(0, unreadCount - 1));
      }
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  };

  // លុបការជូនដំណឹងទាំងអស់ - Clear all notifications
  const handleClearAll = async () => {
    if (!confirm(lang === 'kh' ? 'លុបការជូនដំណឹងទាំងអស់?' : lang === 'vi' ? 'Xóa tất cả thông báo?' : 'Clear all notifications?')) return;
    
    try {
      await deleteAllNotifications();
      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to clear all notifications:', error);
    }
  };
  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return lang === 'kh' ? 'ឥឡូវ' : lang === 'vi' ? 'Vừa xong' : 'Just now';
    if (minutes < 60) return lang === 'kh' ? `${minutes} នាទីមុន` : lang === 'vi' ? `${minutes} phút trước` : `${minutes}m ago`;
    if (hours < 24) return lang === 'kh' ? `${hours} ម៉ោងមុន` : lang === 'vi' ? `${hours} giờ trước` : `${hours}h ago`;
    return lang === 'kh' ? `${days} ថ្ងៃមុន` : lang === 'vi' ? `${days} ngày trước` : `${days}d ago`;
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'password_change_request':
        return 'fa-key';
      case 'password_change_approved':
        return 'fa-check-circle';
      case 'password_change_rejected':
        return 'fa-times-circle';
      default:
        return 'fa-bell';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'password_change_request':
        return 'text-blue-600 dark:text-blue-400';
      case 'password_change_approved':
        return 'text-green-600 dark:text-green-400';
      case 'password_change_rejected':
        return 'text-red-600 dark:text-red-400';
      default:
        return 'text-indigo-600 dark:text-indigo-400';
    }
  };

  // Get translated notification title and message
  const getTranslatedNotification = (notification: Notification) => {
    const notifType = notification.type as keyof typeof t.notifications;
    if (t.notifications[notifType]) {
      return {
        title: t.notifications[notifType].title,
        message: notification.message.includes('@') || notification.message.includes('User ') 
          ? notification.message // Keep user email in original message
          : t.notifications[notifType].message
      };
    }
    return {
      title: notification.title,
      message: notification.message
    };
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleToggle}
        aria-label={lang === 'kh' ? 'ការជូនដំណឹង' : lang === 'vi' ? 'Thông báo' : 'Notifications'}
        aria-expanded={isOpen}
        className={`relative w-10 h-10 rounded-xl ${
          isDarkMode ? 'bg-slate-800 text-indigo-400' : 'bg-slate-100 text-slate-500'
        } flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all border border-transparent dark:border-slate-800`}
      >
        <i className="fa-solid fa-bell"></i>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className={`fixed md:absolute left-4 right-4 md:left-auto md:right-0 top-16 md:top-auto md:mt-2 w-auto md:w-96 max-h-[calc(100vh-5rem)] md:max-h-[32rem] mx-0 max-w-md md:max-w-none ${
          isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
        } border rounded-2xl shadow-2xl overflow-hidden z-50`}>
          {/* Header */}
          <div className={`px-3 sm:px-4 py-3 border-b ${isDarkMode ? 'border-slate-700' : 'border-slate-200'} flex items-center justify-between sticky top-0 ${
            isDarkMode ? 'bg-slate-900' : 'bg-white'
          } z-10`}>
            <h3 className={`font-black text-base sm:text-lg ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              {lang === 'kh' ? 'ការជូនដំណឹង' : lang === 'vi' ? 'Thông báo' : 'Notifications'}
            </h3>
            <div className="flex items-center gap-1.5 sm:gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-[10px] sm:text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap px-1"
                >
                  {lang === 'kh' ? 'សម្គាល់ទាំងអស់' : lang === 'vi' ? 'Đánh dấu tất cả' : 'Mark all read'}
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-[10px] sm:text-xs font-semibold text-red-600 dark:text-red-400 hover:underline whitespace-nowrap px-1"
                >
                  {lang === 'kh' ? 'លុបទាំងអស់' : lang === 'vi' ? 'Xóa tất cả' : 'Clear all'}
                </button>
              )}
            </div>
          </div>

          {/* Notifications List */}
          <div className="overflow-y-auto max-h-[calc(100vh-10rem)] md:max-h-96">
            {isLoading ? (
              <div className="p-6 sm:p-8 text-center">
                <i className="fa-solid fa-spinner fa-spin text-xl sm:text-2xl text-indigo-600 mb-2"></i>
                <p className={`text-xs sm:text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {lang === 'kh' ? 'កំពុងផ្ទុក...' : lang === 'vi' ? 'Đang tải...' : 'Loading...'}
                </p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-6 sm:p-8 text-center">
                <i className="fa-solid fa-inbox text-3xl sm:text-4xl text-slate-400 mb-2 sm:mb-3 block"></i>
                <p className={`text-xs sm:text-sm font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {lang === 'kh' ? 'គ្មានការជូនដំណឹង' : lang === 'vi' ? 'Không có thông báo' : 'No notifications'}
                </p>
              </div>
            ) : (
              <>
                {(showAll ? notifications : notifications.slice(0, 2)).map((notification) => {
                  const translatedNotif = getTranslatedNotification(notification);
                  return (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`px-3 sm:px-4 py-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'} ${
                    !notification.isRead ? (isDarkMode ? 'bg-indigo-900/10' : 'bg-indigo-50/50') : ''
                  } hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group`}
                >
                  <div className="flex gap-2 sm:gap-3">
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full ${
                      isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                    } flex items-center justify-center flex-shrink-0`}>
                      <i className={`fa-solid ${getNotificationIcon(notification.type)} text-sm ${getNotificationColor(notification.type)}`}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h4 className={`font-bold text-xs sm:text-sm ${isDarkMode ? 'text-slate-200' : 'text-slate-900'} leading-snug`}>
                          {translatedNotif.title}
                        </h4>
                        <div className="flex items-center gap-1.5">
                          {!notification.isRead && (
                            <span className="w-2 h-2 bg-indigo-600 rounded-full flex-shrink-0 mt-1"></span>
                          )}
                          <button
                            onClick={(e) => handleDeleteNotification(notification.id, e)}
                            className={`opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/20 flex-shrink-0`}
                            title={lang === 'kh' ? 'លុប' : lang === 'vi' ? 'Xóa' : 'Delete'}
                          >
                            <i className="fa-solid fa-trash text-[10px] sm:text-xs text-red-600 dark:text-red-400"></i>
                          </button>
                        </div>
                      </div>
                      <p className={`text-xs sm:text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mb-1 leading-relaxed`}>
                        {translatedNotif.message}
                      </p>
                      <p className={`text-[10px] sm:text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                        {formatTime(notification.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              );})
                }
                {/* Show More Button */}
                {!showAll && notifications.length > 2 && (
                  <div className={`px-3 sm:px-4 py-3 text-center border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <button
                      onClick={() => setShowAll(true)}
                      className={`text-xs sm:text-sm font-semibold ${
                        isDarkMode ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-700'
                      } transition-colors`}
                    >
                      {lang === 'kh' ? 'បង្ហាញច្រើនទៀត' : lang === 'vi' ? 'Hiển thị thêm' : 'Show more'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
