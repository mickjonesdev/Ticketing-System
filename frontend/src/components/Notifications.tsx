import React, { useState, useRef, useEffect } from 'react';
import { Bell, Check } from 'lucide-react';
import { useStore } from '../store';

interface NotificationsProps {
  onSelectTicket: (ticketId: string) => void;
}

export const Notifications: React.FC<NotificationsProps> = ({ onSelectTicket }) => {
  const { notifications, currentUser, markNotificationAsRead, markAllNotificationsAsRead } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const myNotifications = notifications
    .filter(n => n.userId === currentUser?.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
  const unreadCount = myNotifications.filter(n => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={popoverRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        aria-label={`Toggle notifications. ${unreadCount} unread.`}
        aria-expanded={isOpen}
        className="relative p-2 text-slate-600 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 transition-colors rounded-full hover:bg-slate-200"
      >
        <Bell size={20} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-600 rounded-full border-2 border-white"></span>
        )}
      </button>
      
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-300 overflow-hidden z-50">
          <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50/80 backdrop-blur-sm">
            <h3 className="font-semibold text-sm text-slate-900">Notifications</h3>
            {unreadCount > 0 && (
              <button 
                onClick={markAllNotificationsAsRead} 
                aria-label="Mark all notifications as read"
                className="text-xs text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-blue-600 rounded px-1"
              >
                <Check size={12} aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[400px] overflow-y-auto" role="list" aria-label="Notifications list">
            {myNotifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-600 flex flex-col items-center gap-2">
                <Bell size={24} className="text-slate-400" aria-hidden="true" />
                <p>No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {myNotifications.map(notif => (
                  <div 
                    key={notif.id} 
                    role="button"
                    tabIndex={0}
                    aria-label={`Notification: ${notif.message}. ${notif.read ? 'Read' : 'Unread'}.`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        markNotificationAsRead(notif.id);
                        onSelectTicket(notif.ticketId);
                        setIsOpen(false);
                      }
                    }}
                    className={`p-4 hover:bg-slate-100 cursor-pointer transition-colors focus:outline-none focus:bg-slate-100 ${notif.read ? 'bg-white' : 'bg-blue-50/50'}`}
                    onClick={() => {
                      markNotificationAsRead(notif.id);
                      onSelectTicket(notif.ticketId);
                      setIsOpen(false);
                    }}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <p className={`text-sm ${notif.read ? 'text-slate-700' : 'text-slate-900 font-bold'}`}>
                        {notif.message}
                      </p>
                      {!notif.read && <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0 mt-1.5 shadow-sm" aria-hidden="true"></span>}
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 mt-2 block">
                      {new Date(notif.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
