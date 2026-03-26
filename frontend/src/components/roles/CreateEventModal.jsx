import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

export default function CreateEventModal({
  isOpen,
  eventForm,
  onFormChange,
  onSubmit,
  onClose
}) {
  const [sports, setSports] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchSports();
    }
  }, [isOpen]);

  const fetchSports = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      const headers = {};
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch('http://localhost:8000/api/sports/', {
        headers
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Error fetching sports:', response.status, errorData);
        return;
      }
      
      const data = await response.json();
      setSports(Array.isArray(data) ? data : data.results || []);
    } catch (error) {
      console.error('Error fetching sports:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(4px)'
    }}>
      <div style={{
        background: 'var(--secondary-color)',
        borderRadius: '16px',
        padding: '40px',
        maxWidth: '500px',
        width: '90%',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
        border: '2px solid var(--primary-color)',
        animation: 'slideUp 0.3s ease',
        maxHeight: '90vh',
        overflowY: 'auto'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <h2 style={{ fontSize: '1.8rem', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Plus size={28} /> Create Event
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: 'var(--text-color)',
              padding: '0',
              transition: 'all 0.2s ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.color = 'var(--primary-color)';
              e.currentTarget.style.transform = 'scale(1.2)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.color = 'var(--text-color)';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            ×
          </button>
        </div>

        <form onSubmit={onSubmit} onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
          }
        }}>
          {/* Event Name */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
              Event Name
            </label>
            <input
              type="text"
              name="name"
              value={eventForm.name}
              onChange={onFormChange}
              required
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '8px',
                border: '2px solid var(--primary-color)',
                background: 'var(--secondary-color)',
                color: 'var(--text-color)',
                fontSize: '1rem',
                boxSizing: 'border-box',
                transition: 'all 0.2s ease'
              }}
              onFocus={(e) => {
                e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Sport Dropdown */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
              Sport
            </label>
            <select
              name="sport"
              value={eventForm.sport}
              onChange={onFormChange}
              required
              disabled={loading}
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '8px',
                border: '2px solid var(--primary-color)',
                background: 'var(--secondary-color)',
                color: 'var(--text-color)',
                fontSize: '1rem',
                boxSizing: 'border-box',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
                opacity: loading ? 0.6 : 1
              }}
              onFocus={(e) => {
                e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.boxShadow = 'none';
              }}
            >
              <option value="">{loading ? 'Loading sports...' : 'Select a sport...'}</option>
              {sports.map(sport => (
                <option key={sport.id} value={sport.id}>{sport.name}</option>
              ))}
            </select>
          </div>

          {/* Category Input */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
              Category
            </label>
            <input
              type="text"
              name="category"
              value={eventForm.category}
              onChange={onFormChange}
              required
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '8px',
                border: '2px solid var(--primary-color)',
                background: 'var(--secondary-color)',
                color: 'var(--text-color)',
                fontSize: '1rem',
                boxSizing: 'border-box',
                transition: 'all 0.2s ease'
              }}
              onFocus={(e) => {
                e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Location */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
              Location
            </label>
            <input
              type="text"
              name="location"
              value={eventForm.location}
              onChange={onFormChange}
              required
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '8px',
                border: '2px solid var(--primary-color)',
                background: 'var(--secondary-color)',
                color: 'var(--text-color)',
                fontSize: '1rem',
                boxSizing: 'border-box',
                transition: 'all 0.2s ease'
              }}
              onFocus={(e) => {
                e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Date */}
          <div style={{ marginBottom: '30px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
              Date
            </label>
            <input
              type="date"
              name="date"
              value={eventForm.date}
              onChange={onFormChange}
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '8px',
                border: '2px solid var(--primary-color)',
                background: 'var(--secondary-color)',
                color: 'var(--text-color)',
                fontSize: '1rem',
                boxSizing: 'border-box',
                transition: 'all 0.2s ease'
              }}
              onFocus={(e) => {
                e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '15px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: '12px 24px',
                borderRadius: '8px',
                border: '2px solid var(--primary-color)',
                background: 'transparent',
                color: 'var(--primary-color)',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = 'var(--primary-color)';
                e.currentTarget.style.color = 'white';
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(7, 100, 241, 0.3)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--primary-color)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                flex: 1,
                padding: '12px 24px',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, var(--primary-color) 0%, #0652dd 100%)',
                color: 'white',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 12px rgba(7, 100, 241, 0.3)'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.5), inset 0 0 20px rgba(255, 255, 255, 0.2)';
                e.currentTarget.style.filter = 'brightness(1.1)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(7, 100, 241, 0.3)';
                e.currentTarget.style.filter = 'brightness(1)';
              }}
            >
              Create Event
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
