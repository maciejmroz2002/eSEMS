import React, { useState, useEffect } from 'react'

export default function ProfileModal({ user, isOpen, onClose }) {
  const [playerInfo, setPlayerInfo] = useState(null);
  const [loadingPlayer, setLoadingPlayer] = useState(false);

  // Fetch player info
  useEffect(() => {
    if (isOpen && user?.id) {
      fetchPlayerInfo();
    }
  }, [isOpen, user?.id]);

  const fetchPlayerInfo = async () => {
    try {
      setLoadingPlayer(true);
      const response = await fetch(`http://localhost:8000/api/players/?user=${user.id}`);
      if (!response.ok) throw new Error('Failed to fetch player info');
      const data = await response.json();
      const playerData = (data.results || data)[0];
      if (playerData) {
        setPlayerInfo(playerData);
      }
    } catch (err) {
      console.error('Error fetching player info:', err);
      setPlayerInfo(null);
    } finally {
      setLoadingPlayer(false);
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
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(3px)'
    }}
    onClick={onClose}
    >
      <div style={{
        backgroundColor: 'var(--secondary-color)',
        borderRadius: '12px',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
        maxWidth: '450px',
        width: '90%',
        animation: 'slideUp 0.3s ease',
        overflow: 'hidden'
      }}
      onClick={(e) => e.stopPropagation()}
      >
        {/* Header with gradient - matching NotificationsModal */}
        <div style={{
          background: 'linear-gradient(135deg, var(--primary-color) 0%, #0429a1 100%)',
          padding: '20px',
          color: '#fff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <h2 style={{ margin: 0, fontSize: '1.3em', fontWeight: '600' }}>Profile</h2>
          <button
            onClick={onClose}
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
            onMouseOver={(e) => e.target.style.transform = 'scale(1.2)'}
            onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div style={{
          padding: '25px'
        }}>
          {/* Username with Role Tag */}
          <div style={{ marginBottom: '25px' }}>
            <label style={{
              display: 'block',
              fontSize: '0.7em',
              fontWeight: '700',
              textTransform: 'uppercase',
              color: '#999',
              marginBottom: '8px',
              letterSpacing: '1px',
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}>Username</label>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap'
            }}>
              <p style={{
                margin: 0,
                fontSize: '1.2em',
                fontWeight: '500',
                color: 'var(--dark-text)',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                lineHeight: '1.4'
              }}>{user?.username || 'N/A'}</p>
              <div style={{
                fontSize: '0.75em',
                fontWeight: 'bold',
                color: '#fff',
                backgroundColor: 'var(--primary-color)',
                padding: '4px 10px',
                borderRadius: '12px',
                width: 'fit-content',
                textTransform: 'capitalize'
              }}>
                {user?.role || 'viewer'}
              </div>
            </div>
          </div>

          {/* Player-specific info section */}
          {playerInfo && (
            <div style={{
              backgroundColor: 'var(--light-gray)',
              padding: '20px',
              borderRadius: '18px',
              border: '1px solid var(--border-color)'
            }}>
              <h3 style={{
                margin: '0 0 18px 0',
                fontSize: '0.95em',
                fontWeight: '700',
                textTransform: 'uppercase',
                color: '#999',
                letterSpacing: '1px',
                fontFamily: 'system-ui, -apple-system, sans-serif'
              }}>Team Information</h3>

              <div style={{ marginBottom: '18px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '0.7em',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  color: '#999',
                  marginBottom: '8px',
                  letterSpacing: '1px',
                  fontFamily: 'system-ui, -apple-system, sans-serif'
                }}>Team</label>
                <p style={{
                  margin: 0,
                  fontSize: '1.05em',
                  fontWeight: '500',
                  color: 'var(--dark-text)',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  lineHeight: '1.4'
                }}>{playerInfo?.team_name || 'N/A'}</p>
              </div>

              {playerInfo?.jersey_number && (
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '0.7em',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    color: '#999',
                    marginBottom: '8px',
                    letterSpacing: '1px',
                    fontFamily: 'system-ui, -apple-system, sans-serif'
                  }}>Jersey Number</label>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#fff',
                    color: 'var(--dark-text)',
                    width: '50px',
                    height: '50px',
                    borderRadius: '15px',
                    fontSize: '1.4em',
                    fontWeight: 'bold',
                    border: '2px solid var(--primary-color)',
                    fontFamily: 'system-ui, -apple-system, sans-serif'
                  }}>
                    #{playerInfo.jersey_number}
                  </div>
                </div>
              )}
            </div>
          )}

          {loadingPlayer && (
            <div style={{
              fontSize: '0.85em',
              color: '#999',
              fontStyle: 'italic',
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}>
              Loading player info...
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from {
            transform: translateY(40px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}
