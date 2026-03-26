import { useState } from 'react'
import '../styles/Signup.css'

function Signup({ onSwitchToLogin }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    role: 'viewer',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const roleOptions = [
    { value: 'viewer', label: 'Viewer' },
    { value: 'player', label: 'Player (requires approval)' },
    { value: 'team_leader', label: 'Team Leader (requires approval)' },
    { value: 'judge', label: 'Judge/Referee (requires approval)' },
    { value: 'organizer', label: 'Organizer (requires approval)' },
  ]

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    try {
      const response = await fetch('http://localhost:8000/api/auth/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          first_name: formData.firstName,
          last_name: formData.lastName,
          role: formData.role,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.username?.[0] || 
                            errorData.email?.[0] || 
                            errorData.password?.[0] ||
                            Object.values(errorData).flat().join(', ') ||
                            'Failed to create account'
        throw new Error(errorMessage)
      }

      const result = await response.json()
      
      if (result.is_approved) {
        setSuccess(`Account created! Redirecting to login...`)
      } else {
        setSuccess(`Account created! Your ${result.role.replace('_', ' ')} request is pending approval. Redirecting to login...`)
      }
      
      setFormData({
        firstName: '',
        lastName: '',
        username: '',
        email: '',
        password: '',
        role: 'viewer',
      })

      setTimeout(() => {
        if (onSwitchToLogin) {
          onSwitchToLogin()
        }
      }, 2500)
    } catch (err) {
      setError(err.message)
      console.error('Signup error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-modal signup-modal">
      <div className="auth-header">
        <h2>Create an account</h2>
        <p>Create an account to register for events, track your schedule, and view full match results.</p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-row">
          <div className="form-field">
            <label>First name <span className="required">*</span></label>
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="First name"
              disabled={loading}
              required
            />
          </div>
          <div className="form-field">
            <label>Last name <span className="required">*</span></label>
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="Last name"
              disabled={loading}
              required
            />
        </div>
        </div>

        <div className="form-field">
          <label>Username <span className="required">*</span></label>
          <input
            type="text"
            name="username"
            value={formData.username}
            onChange={handleChange}
            placeholder="Choose a username"
            disabled={loading}
            required
          />
        </div>

        <div className="form-field">
          <label>Email <span className="required">*</span></label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="your@email.com"
            disabled={loading}
            required
          />
        </div>

        <div className="form-field">
          <label>Password <span className="required">*</span></label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Min 6 characters"
            disabled={loading}
            required
          />
        </div>

        <div className="form-field">
          <label>Register as</label>
          <select
            name="role"
            value={formData.role}
            onChange={handleChange}
            disabled={loading}
          >
            {roleOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {error && <div className="auth-error">{error}</div>}
        {success && <div className="auth-success">{success}</div>}

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Sign up'}
        </button>
      </form>

      <div className="auth-footer">
        <span>Already have an account? </span>
        <button type="button" className="link-btn" onClick={onSwitchToLogin}>
          Log in
        </button>
      </div>
    </div>
  )
}

export default Signup
