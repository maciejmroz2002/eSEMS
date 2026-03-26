import { useState } from 'react'
import '../styles/Login.css'

function Login({ onLogin, onSwitchToSignup }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const tokenResponse = await fetch('http://localhost:8000/api/auth/token/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })

      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.json()
        throw new Error(errorData.detail || 'Invalid username or password')
      }

      const tokens = await tokenResponse.json()
      localStorage.setItem('accessToken', tokens.access)
      localStorage.setItem('refreshToken', tokens.refresh)

      const userResponse = await fetch('http://localhost:8000/api/users/me/', {
        headers: { 'Authorization': `Bearer ${tokens.access}` },
      })

      if (userResponse.ok) {
        const user = await userResponse.json()
        onLogin(user)
      } else {
        const usersResponse = await fetch('http://localhost:8000/api/users/', {
          headers: { 'Authorization': `Bearer ${tokens.access}` },
        })
        const usersData = await usersResponse.json()
        const users = usersData.results || usersData
        const foundUser = users.find(u => u.username === username)
        if (foundUser) {
          onLogin(foundUser)
        } else {
          onLogin({ username, role: 'viewer' })
        }
      }
    } catch (err) {
      setError(err.message || 'Error connecting to server. Please try again.')
      console.error('Login error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-modal">
      <div className="auth-header">
        <h2>Log in</h2>
        <p>Log in to access your schedule, events, and full match details.</p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-field">
          <label>Username <span className="required">*</span></label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your username"
            disabled={loading}
            required
          />
        </div>

        <div className="form-field">
          <label>Password <span className="required">*</span></label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            disabled={loading}
            required
          />
        </div>

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" className="auth-submit" disabled={loading || !username || !password}>
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <div className="auth-footer">
        <span>Don't have an account? </span>
        <button type="button" className="link-btn" onClick={onSwitchToSignup}>
          Sign up
        </button>
      </div>
    </div>
  )
}

export default Login
