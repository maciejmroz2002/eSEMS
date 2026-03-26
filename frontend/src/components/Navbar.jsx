import { useState, useEffect, useCallback } from 'react'
import { Bell, User, Moon, Sun, LogOut } from 'lucide-react'
import ProfileModal from './ProfileModal'
import NotificationsModal from './NotificationsModal'
import '../styles/theme.css'

function Navbar({ onShowAuth, onToggleAuthMode, user, onLogout, highlightedTournament, onHomeClick }) {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [showNotificationsModal, setShowNotificationsModal] = useState(false)
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)

  useEffect(() => {
    // Load theme preference
    const savedTheme = localStorage.getItem('theme')
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark-mode')
      setIsDarkMode(true)
    } else {
      document.documentElement.classList.remove('dark-mode')
      setIsDarkMode(false)
    }
  }, [])

  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:8000/api/notifications/?user=${user.id}&status=unread`)
      if (!response.ok) throw new Error('Failed to fetch notifications')
      const data = await response.json()
      setUnreadNotificationCount((data.results || data).length)
    } catch (err) {
      console.error('Error fetching unread count:', err)
    }
  }, [user?.id])

  // Fetch unread notifications count
  useEffect(() => {
    if (user?.id) {
      fetchUnreadCount()
      // Poll for new notifications every 30 seconds
      const interval = setInterval(fetchUnreadCount, 30000)
      return () => clearInterval(interval)
    }
  }, [user?.id, fetchUnreadCount])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const toggleTheme = () => {
    const htmlElement = document.documentElement
    htmlElement.classList.toggle('dark-mode')

    if (htmlElement.classList.contains('dark-mode')) {
      localStorage.setItem('theme', 'dark')
      setIsDarkMode(true)
    } else {
      localStorage.setItem('theme', 'light')
      setIsDarkMode(false)
    }
  }

  const handleNavClick = (e, id) => {
    e.preventDefault()
    const element = document.getElementById(id)
    if (element) {
      const offset = 90
      window.scrollTo({
        top: element.offsetTop - offset,
        behavior: 'smooth',
      })
    }
    setIsMenuOpen(false)
  }

  return (
    <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="nav-container">
        <div className="nav-logo">
          <img src="/Logo.svg" alt="eSEMS-logo" />
          <a href="#" onClick={(e) => {
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}>eSEMS</a>
        </div>

        {/* Show navigation links only if not logged in */}
        {!user && (
          <ul className={`nav-menu ${isMenuOpen ? 'active' : ''}`} id="navMenu">
            <li><a href="#" onClick={(e) => handleNavClick(e, 'hero')} className="nav-link">Home</a></li>
            <li><a href="#" onClick={(e) => handleNavClick(e, 'about')} className="nav-link">About</a></li>
            <li><a href="#" onClick={(e) => handleNavClick(e, 'features')} className="nav-link">Features</a></li>
            <li><a href="#" onClick={(e) => handleNavClick(e, 'roles')} className="nav-link">User Roles</a></li>
          </ul>
        )}

        {/* Show dashboard navigation only if logged in and not a team_leader, judge, or admin */}
        {user && user.role !== 'team_leader' && user.role !== 'judge' && user.role !== 'admin' && (
          <ul className={`nav-menu ${isMenuOpen ? 'active' : ''}`} id="navMenu">
            {user.role === 'organizer' ? (
              <li><a href="#" onClick={(e) => {
                e.preventDefault();
                if (onHomeClick) {
                  onHomeClick();
                } else {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
                setIsMenuOpen(false);
              }} className="nav-link">Home</a></li>
            ) : (
              <li><a href="#" onClick={(e) => handleNavClick(e, 'events')} className="nav-link">Events</a></li>
            )}
            {highlightedTournament && (
              <>
                <li><a href="#" onClick={(e) => handleNavClick(e, 'matchesCarousel')} className="nav-link">Results</a></li>
                <li><a href="#" onClick={(e) => handleNavClick(e, 'standings')} className="nav-link">Standings</a></li>
              </>
            )}
          </ul>
        )}

        <div className="nav-right">
          {/* Show Dark/Light and Login button if not logged in */}
          {!user && (
            <>
              <button 
                className="nav-link-btn" 
                onClick={toggleTheme}
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--text-color, #fff)',
                  fontSize: '1.4em',
                  cursor: 'pointer',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.15)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
                title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDarkMode ? <Sun size={24} color="#fff" /> : <Moon size={24} color="#000" />}
              </button>
              <button 
                className="nav-link-btn" 
                onClick={() => {
                  onToggleAuthMode(false);
                  onShowAuth();
                }}
                style={{
                  background: 'linear-gradient(135deg, var(--primary-color) 0%, #0429a1 100%)',
                  border: '2px solid var(--primary-color)',
                  color: '#fff',
                  fontSize: '0.9em',
                  fontWeight: '600',
                  cursor: 'pointer',
                  padding: '10px 16px',
                  borderRadius: '8px',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 12px rgba(7, 64, 241, 0.3)'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-2px)'
                  e.target.style.boxShadow = '0 6px 16px rgba(7, 64, 241, 0.4)'
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)'
                  e.target.style.boxShadow = '0 4px 12px rgba(7, 64, 241, 0.3)'
                }}
                title="Login to app"
              >
                Login
              </button>
            </>
          )}

          {/* Show user info and logout if logged in */}
          {user && (
            <>
              {/* Notification Bell Icon */}
              <button
                onClick={() => setShowNotificationsModal(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: isDarkMode ? '#fff' : '#000',
                  fontSize: '1.4em',
                  cursor: 'pointer',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.15)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
                title="Notifications"
              >
                <Bell size={24} color={isDarkMode ? '#fff' : '#000'} />
                {unreadNotificationCount > 0 && (
                  <div style={{
                    position: 'absolute',
                    top: '-2px',
                    right: '0px',
                    backgroundColor: '#dc3545',
                    color: '#fff',
                    borderRadius: '50%',
                    width: '20px',
                    height: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.65em',
                    fontWeight: '700',
                    border: '2px solid var(--secondary-color)'
                  }}>
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </div>
                )}
              </button>
              {/* Profile Button */}
              <button
                onClick={() => setShowProfileModal(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: isDarkMode ? '#fff' : '#000',
                  fontSize: '1.4em',
                  cursor: 'pointer',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.15)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
                title="View profile"
              >
                <User size={24} color={isDarkMode ? '#fff' : '#000'} />
              </button>
              <button 
                className="nav-link-btn" 
                onClick={toggleTheme}
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--text-color, #fff)',
                  fontSize: '1.4em',
                  cursor: 'pointer',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.15)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
                title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDarkMode ? <Sun size={24} color="#fff" /> : <Moon size={24} color="#000" />}
              </button>
              <button 
                className="nav-link-btn" 
                onClick={onLogout}
                style={{
                  background: isDarkMode ? '#333' : '#e0e0e0',
                  border: '2px solid transparent',
                  color: isDarkMode ? '#fff' : '#000',
                  fontSize: '1em',
                  fontWeight: '600',
                  cursor: 'pointer',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = isDarkMode ? '0 4px 12px rgba(255, 255, 255, 0.1)' : '0 4px 12px rgba(0, 0, 0, 0.2)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)'
                }}
                title="Logout from app"
              >
                <LogOut size={20} color={isDarkMode ? '#fff' : '#000'} />
              </button>
              <ProfileModal 
                user={user}
                isOpen={showProfileModal}
                onClose={() => setShowProfileModal(false)}
                onOpenNotifications={() => setShowNotificationsModal(true)}
              />
              <NotificationsModal
                isOpen={showNotificationsModal}
                onClose={() => {
                  setShowNotificationsModal(false)
                  fetchUnreadCount()
                }}
                userId={user.id}
              />
            </>
          )}

          <div 
            className={`hamburger ${isMenuOpen ? 'active' : ''}`}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
