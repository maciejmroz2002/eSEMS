import React, { useState, useEffect } from 'react';
import '../styles/NotificationsModal.css';

export default function NotificationsModal({ isOpen, onClose, userId }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch notifications on modal open
  useEffect(() => {
    if (isOpen && userId) {
      fetchNotifications();
    }
  }, [isOpen, userId]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/api/notifications/?user=${userId}`);
      if (!response.ok) throw new Error('Failed to fetch notifications');
      const data = await response.json();
      setNotifications(data.results || data);
      setError(null);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notifId) => {
    try {
      await fetch(`http://localhost:8000/api/notifications/${notifId}/mark_read/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      // Update local state
      setNotifications(prev => 
        prev.map(n => n.id === notifId ? { ...n, status: 'read' } : n)
      );
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadNotifs = notifications.filter(n => n.status === 'unread');
      
      for (const notif of unreadNotifs) {
        await fetch(`http://localhost:8000/api/notifications/${notif.id}/mark_read/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });
      }
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => ({ ...n, status: 'read' }))
      );
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  };

  const handleClose = () => {
    onClose();
  };

  const handleNotificationClick = (notif) => {
    if (notif.status === 'unread') {
      markAsRead(notif.id);
    }
  };

  if (!isOpen) return null;

  const hasUnread = notifications.some(n => n.status === 'unread');

  return (
    <div className="notifications-modal-overlay" onClick={handleClose}>
      <div className="notifications-modal" onClick={(e) => e.stopPropagation()}>
        <div className="notifications-header">
          <h3>Notifications</h3>
          <button 
            className="close-btn" 
            onClick={handleClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#fff',
              fontSize: '2em',
              cursor: 'pointer',
              padding: 0,
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'transform 0.2s ease'
            }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.2)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            ×
          </button>
        </div>

        <div className="notifications-content">
          {loading && <div className="loading">Loading notifications...</div>}
          
          {error && <div className="error">Error: {error}</div>}
          
          {!loading && notifications.length === 0 && (
            <div className="empty-state">No notifications</div>
          )}
          
          {!loading && notifications.length > 0 && (
            <div className="notifications-list">
              {notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className={`notification-item ${notif.status === 'unread' ? 'unread' : 'read'}`}
                  onClick={() => handleNotificationClick(notif)}
                  style={{ cursor: notif.status === 'unread' ? 'pointer' : 'default' }}
                >
                  <div className="notification-message">{notif.message}</div>
                  <div className="notification-meta">
                    <span className={`status-badge ${notif.status}`}>
                      {notif.status === 'read' ? '✓ Read' : '● Unread'}
                    </span>
                    <span className="notification-date">
                      {new Date(notif.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {notifications.length > 0 && hasUnread && (
          <div className="notifications-footer">
            <button
              onClick={markAllAsRead}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, var(--primary-color) 0%, #0429a1 100%)',
                color: '#fff',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                fontSize: '0.95em'
              }}
              onMouseOver={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
            >
              ✓ Mark All as Read
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
