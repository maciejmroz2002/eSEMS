import React from 'react'
import '../styles/theme.css'

export default function Footer() {
  return (
    <footer className="footer" style={{
      marginTop: 'auto',
      borderTop: '1px solid var(--border-color)',
      padding: '40px 0 20px',
      backgroundColor: 'var(--secondary-color)',
      color: 'var(--dark-text)',
      transition: 'all 0.3s ease'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 32px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '40px',
        marginBottom: '40px',
        textAlign: 'center'
      }}>
        <div>
          <h4 className="footer-title" style={{
            color: 'var(--primary-color)',
            marginBottom: '15px',
            fontSize: '1.1em',
            fontWeight: '600'
          }}>eSEMS</h4>
          <p style={{ margin: 0, fontSize: '0.95em', color: '#666' }}>
            Sports Event Management System - Streamline your tournaments and events
          </p>
        </div>
      </div>

      <div style={{
        textAlign: 'center',
        paddingTop: '30px',
        borderTop: '1px solid var(--border-color)',
        fontSize: '0.9em',
        color: '#999'
      }}>
        <p style={{ margin: 0 }}>&copy; 2026 eSEMS. All rights reserved. | Sports Event Management System</p>
      </div>
    </footer>
  );
}
