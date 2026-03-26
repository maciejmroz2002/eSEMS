import Login from './Login'
import Signup from './Signup'
import '../styles/theme.css'

function LandingPage({ showAuth, showSignup, onShowAuth, onToggleAuthMode, onLoginSuccess }) {
  return (
    <>
      {/* Auth Modal Overlay */}
      {showAuth && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          zIndex: 98,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
        }}>
          <div style={{ position: 'relative' }}>
            <button
              onClick={onShowAuth}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                fontSize: '24px',
                cursor: 'pointer',
                color: '#666',
                zIndex: 10,
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '4px',
                transition: 'background 0.2s'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#f0f0f0'}
              onMouseOut={(e) => e.currentTarget.style.background = 'none'}
            >
              ✕
            </button>

            {showSignup ? (
              <Signup 
                onSignupSuccess={onLoginSuccess}
                onSwitchToLogin={() => onToggleAuthMode(false)}
              />
            ) : (
              <Login 
                onLogin={onLoginSuccess}
                onSwitchToSignup={() => onToggleAuthMode(true)}
              />
            )}
          </div>
        </div>
      )}

      {/* Landing Page Content */}
      <div style={{
        flex: 1,
      }}>
        {/* Hero Section */}
        <div className="hero" id="hero">
        <div className="hero-left">
          <img src="/hero_bg.png" alt="playing-football" />
          <div className="logo-text">
            <img src="/Logo.svg" alt="eSEMS-logo" />
            <div>
              <h1>Sports</h1>
              <h2>Event</h2>
            </div>
          </div>
        </div>

        <div className="hero-right">
          <div className="hero-top">
            <div className="hero-top-content">
              <p className="satisfied-users">The Smart Way to Manage Sports</p>
              <h2>Manage sports events in one smart digital system</h2>
              <p>Create and manage events, join competitions, organize schedules, track participants and teams, and follow live results and updates in real time all from one powerful, unified sports management platform.</p>
            </div>
          </div>

          <div className="hero-bottom">
            <p style={{ fontSize: '1.4em', fontWeight: 'bold', marginBottom: '20px', color: '#fff' }}>Sign up to Sports Event System</p>
            <div style={{ marginTop: '20px' }}>
              <button
                className="cta-button"
                onClick={() => {
                  onShowAuth();
                  onToggleAuthMode(true);
                }}
                style={{
                  width: '100%',
                  padding: '14px 24px',
                  backgroundColor: '#fff',
                  color: '#0740F1',
                  border: '2px solid #fff',
                  borderRadius: '4px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  fontSize: '16px',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
                }}
                onMouseOver={(e) => {
                  e.target.style.backgroundColor = '#0740F1'
                  e.target.style.color = '#fff'
                  e.target.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.3)'
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = '#fff'
                  e.target.style.color = '#0740F1'
                  e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)'
                }}
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* About Section */}
      <section className="about-section" id="about">
        <div className="about-label">ABOUT US</div>
        <div className="about-container">
          <div className="about-content">
            <h2 className="about-heading">
              <span className="highlight">The results we achieve every day</span>
              <br />
              <span className="highlight">consistently confirm our stability,</span>
              <br />
              professionalism, and the trust our
              <br />
              customers place in us across a wide
              <br />
              range of sports
            </h2>
          </div>
          
          <div className="about-stats-wrapper">
            <img src="/map.png" alt="world map" className="map-background" />
            <div className="about-stats">
              <div className="stat-item">
                <div className="stat-number">85%</div>
                <div className="stat-description">
                  faster event management<br />through a structured system
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-number">&gt;300</div>
                <div className="stat-description">
                  active users every month<br />organizers, participants, and viewers
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-number">100%</div>
                <div className="stat-description">
                  focus on core functionality clear workflows<br />without unnecessary complexity
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-number">&gt;10</div>
                <div className="stat-description">
                  sports and event formats<br />supported within the system
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section features" id="features">
        <div className="container">
          <h2>Key Features</h2>
          <div className="features-grid">
            <div className="feature-card">
              <h3>Event Management</h3>
              <p>Create, edit, and manage sports events with ease. Set up tournaments, leagues, and matches in minutes.</p>
            </div>
            <div className="feature-card">
              <h3>Team & Player Management</h3>
              <p>Register teams and players, manage rosters, and track player statistics throughout the season.</p>
            </div>
            <div className="feature-card">
              <h3>Smart Scheduling</h3>
              <p>Automatic match scheduling with support for group stages and brackets. Eliminate scheduling conflicts.</p>
            </div>
            <div className="feature-card">
              <h3>Real-Time Rankings</h3>
              <p>Automatic generation of rankings and statistics. View live results and standings instantly.</p>
            </div>
            <div className="feature-card">
              <h3>Result Verification</h3>
              <p>Secure result entry workflow with verification process to ensure accuracy and transparency.</p>
            </div>
            <div className="feature-card">
              <h3>Role-Based Access</h3>
              <p>Multiple user roles with strict access control. Administrators, organizers, judges, and spectators all have tailored views.</p>
            </div>
          </div>
        </div>
      </section>

      {/* User Roles Section */}
      <section className="section user-roles" id="roles">
        <div className="container">
          <h2>User Roles</h2>
          <div className="roles-grid">
            <div className="role-card">
              <h3>Administrator</h3>
              <p>User management, role assignment, and system configuration. Full system control.</p>
            </div>
            <div className="role-card">
              <h3>Organizer</h3>
              <p>Event creation, tournament setup, schedule publishing, and result verification.</p>
            </div>
            <div className="role-card">
              <h3>Judge</h3>
              <p>Match result entry and verification to ensure accurate scoring.</p>
            </div>
            <div className="role-card">
              <h3>Team Leader</h3>
              <p>Team management, roster control, and player information updates.</p>
            </div>
            <div className="role-card">
              <h3>Player</h3>
              <p>Personal profile management, view schedules, and track personal statistics.</p>
            </div>
            <div className="role-card">
              <h3>Spectator</h3>
              <p>Public access to events, schedules, rankings, and statistics.</p>
            </div>
          </div>
        </div>
      </section>
      </div>
    </>
  )
}

export default LandingPage
