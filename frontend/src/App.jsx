import { useState, useEffect } from 'react'
import './App.css'
import Navbar from './components/Navbar'
import LandingPage from './components/LandingPage'
import Dashboard from './components/Dashboard'
import Footer from './components/Footer'
import '../src/styles/theme.css'

function App() {
  const [user, setUser] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  const [showSignup, setShowSignup] = useState(false)
  const [loading, setLoading] = useState(true)


  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem('accessToken')
      
      if (token) {
        try {
          const response = await fetch('http://localhost:8000/api/users/me/', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
          
          if (response.ok) {
            const userData = await response.json()
            setUser(userData)
          } else {
            localStorage.removeItem('accessToken')
            localStorage.removeItem('refreshToken')
          }
        } catch (err) {
          console.error('Error restoring session:', err)
          localStorage.removeItem('accessToken')
          localStorage.removeItem('refreshToken')
        }
      }
      
      setLoading(false)
    }
    
    restoreSession()
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    setUser(null)
  }

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        background: 'var(--secondary-color, #1a1a2e)',
        color: '#fff',
        fontSize: '1.2em'
      }}>
        Loading...
      </div>
    )
  }

  if (user) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Dashboard 
          user={user}
          onLogout={handleLogout}
        />
        <Footer />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar onShowAuth={() => setShowAuth(!showAuth)} onToggleAuthMode={setShowSignup} />
      <LandingPage 
        showAuth={showAuth}
        showSignup={showSignup}
        onShowAuth={() => setShowAuth(!showAuth)}
        onToggleAuthMode={setShowSignup}
        onLoginSuccess={(loginUser) => {
          setUser(loginUser)
          localStorage.setItem('user', JSON.stringify(loginUser))
          setShowAuth(false)
          setShowSignup(false)
        }}
      />
      <Footer />
    </div>
  )
}

export default App
