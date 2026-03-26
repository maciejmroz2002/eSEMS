import React, { useState, useEffect, useRef } from 'react';
import { Lock, Users, Send, Trophy, Sparkles, ChevronDown, X, Check } from 'lucide-react';
import '../../styles/Dashboard.css';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('users');
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [sports, setSports] = useState([]);
  const hasFetched = useRef(false);
  
  // Notification form state
  const [notificationForm, setNotificationForm] = useState({
    message: '',
    recipientType: 'all', // all, judges, username, team
    selectedValue: ''
  });

  // Sport form state
  const [sportForm, setSportForm] = useState({
    name: '',
    is_team_sport: true
  });

  const fetchAllData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${localStorage.getItem('accessToken')}` };
      
      // Fetch all users and filter for pending status on frontend
      const allUsersRes = await fetch('http://localhost:8000/api/users/?limit=999', { headers });
      if (allUsersRes.ok) {
        const allUserData = await allUsersRes.json();
        const allUsersArray = Array.isArray(allUserData) ? allUserData : allUserData.results || [];
        // Filter only users with pending approval status
        const pending = allUsersArray.filter(u => u.approval_status === 'pending');
        setPendingUsers(pending);
        setAllUsers(allUsersArray);
      }

      // Fetch sports
      const sportsRes = await fetch('http://localhost:8000/api/sports/?limit=999', { headers });
      if (sportsRes.ok) {
        const sportsData = await sportsRes.json();
        setSports(Array.isArray(sportsData) ? sportsData : sportsData.results || []);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetchAllData();
    }
  }, []);

  const handleApproveUser = async (userId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/users/${userId}/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ approval_status: 'approved' })
      });
      
      if (response.ok) {
        setPendingUsers(pendingUsers.filter(u => u.id !== userId));
        alert('User approved successfully!');
      }
    } catch (err) {
      console.error('Error approving user:', err);
      alert('Failed to approve user');
    }
  };

  const handleSendNotification = async () => {
    if (!notificationForm.message.trim()) {
      alert('Please enter a message');
      return;
    }

    try {
      let recipients = [];

      if (notificationForm.recipientType === 'all') {
        recipients = allUsers.map(u => u.id);
      } else if (notificationForm.recipientType === 'judges') {
        recipients = allUsers.filter(u => u.role === 'judge').map(u => u.id);
      } else if (notificationForm.recipientType === 'organizers') {
        recipients = allUsers.filter(u => u.role === 'organizer').map(u => u.id);
      } else if (notificationForm.recipientType === 'team_leaders') {
        recipients = allUsers.filter(u => u.role === 'team_leader').map(u => u.id);
      } else if (notificationForm.recipientType === 'players') {
        recipients = allUsers.filter(u => u.role === 'player').map(u => u.id);
      } else if (notificationForm.recipientType === 'viewers') {
        recipients = allUsers.filter(u => u.role === 'viewer').map(u => u.id);
      } else if (notificationForm.recipientType === 'username') {
        const user = allUsers.find(u => u.username === notificationForm.selectedValue);
        if (user) recipients = [user.id];
      }

      for (const recipientId of recipients) {
        await fetch('http://localhost:8000/api/notifications/', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user: recipientId,
            message: notificationForm.message,
            is_read: false
          })
        });
      }

      setNotificationForm({ message: '', recipientType: 'all', selectedValue: '' });
      alert('Notifications sent successfully!');
    } catch (err) {
      console.error('Error sending notification:', err);
      alert('Failed to send notifications');
    }
  };

  const handleCreateTeam = async () => {
    if (!teamForm.name || !teamForm.sport_id) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const method = editingTeamId ? 'PATCH' : 'POST';
      const url = editingTeamId 
        ? `http://localhost:8000/api/teams/${editingTeamId}/`
        : 'http://localhost:8000/api/teams/';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: teamForm.name,
          sport: teamForm.sport_id,
          team_leader: teamForm.team_leader_id || null
        })
      });

      if (response.ok) {
        setTeamForm({ name: '', sport_id: '', team_leader_id: '' });
        setEditingTeamId(null);
        fetchAllData();
        alert('Team saved successfully!');
      }
    } catch (err) {
      console.error('Error saving team:', err);
      alert('Failed to save team');
    }
  };

  const handleCreateSport = async () => {
    if (!sportForm.name.trim()) {
      alert('Please enter a sport name');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/sports/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: sportForm.name,
          is_team_sport: sportForm.is_team_sport
        })
      });

      if (response.ok) {
        setSportForm({ name: '', is_team_sport: true });
        fetchAllData();
        alert('Sport created successfully!');
      }
    } catch (err) {
      console.error('Error creating sport:', err);
      alert('Failed to create sport');
    }
  };

  // Get all team leaders from database
  const getAllTeamLeaders = () => {
    return allUsers.filter(u => u.role === 'team_leader');
  };

  // Handle updating team leader for existing team
  const handleUpdateTeamLeader = async (teamId, newTeamLeaderId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/teams/${teamId}/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          team_leader: newTeamLeaderId || null
        })
      });

      if (response.ok) {
        // Update local state immediately
        const updatedTeams = teams.map(t => 
          t.id === teamId ? { ...t, team_leader: newTeamLeaderId || null } : t
        );
        setTeams(updatedTeams);
        setTeamsForTl(updatedTeams);
        
        // Also fetch fresh data in background
        setTimeout(() => fetchAllData(), 500);
        alert('Team leader updated successfully!');
      } else {
        alert('Failed to update team leader');
      }
    } catch (err) {
      console.error('Error updating team leader:', err);
      alert('Failed to update team leader');
    }
  };

  const handleOpenDjangoAdmin = () => {
    window.open('http://localhost:8000/admin/', '_blank');
  };

  return (
    <main className="dashboard-main">
      <div className="dashboard-container" style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <div style={{ padding: '40px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '30px' }}>
            <Lock size={32} color="var(--primary-color)" />
            <h1 style={{ fontSize: '2rem', margin: 0 }}>Administrator Dashboard</h1>
          </div>

          <div style={{ marginBottom: '30px' }}>
            <button
              onClick={handleOpenDjangoAdmin}
              style={{
                background: 'var(--primary-color)',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '8px',
                fontSize: '0.95rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 2px 8px rgba(7, 100, 241, 0.3)'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = 'rgba(7, 100, 241, 0.9)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(7, 100, 241, 0.5)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = 'var(--primary-color)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(7, 100, 241, 0.3)';
              }}
            >
              Open Advanced Admin Panel
            </button>
          </div>

          {/* Tab Navigation */}
          <div style={{
            display: 'flex',
            gap: '12px',
            marginBottom: '30px',
            flexWrap: 'wrap',
            borderBottom: '2px solid rgba(7, 100, 241, 0.2)',
            paddingBottom: '12px'
          }}>
            {['users', 'notifications', 'sports'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  background: activeTab === tab ? 'var(--primary-color)' : 'transparent',
                  color: activeTab === tab ? 'white' : 'var(--text-color)',
                  border: activeTab === tab ? 'none' : '2px solid var(--primary-color)',
                  padding: '10px 16px',
                  borderRadius: '8px',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textTransform: 'capitalize'
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div style={{ background: 'var(--secondary-color)', padding: '30px', borderRadius: '12px', marginBottom: '30px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <Users size={24} color="var(--primary-color)" />
                <h2 style={{ margin: 0 }}>User Approvals</h2>
              </div>
              
              {pendingUsers.length === 0 ? (
                <p style={{ color: '#999', textAlign: 'center', padding: '40px 0' }}>No pending user approvals</p>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {pendingUsers.map(user => (
                    <div
                      key={user.id}
                      style={{
                        background: 'rgba(7, 100, 241, 0.05)',
                        border: '1px solid rgba(7, 100, 241, 0.2)',
                        padding: '16px',
                        borderRadius: '8px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <p style={{ margin: '0 0 4px 0', fontWeight: '600' }}>{user.username}</p>
                        <p style={{ margin: 0, fontSize: '0.9rem', color: '#999' }}>{user.email}</p>
                        <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--primary-color)' }}>
                          Role: {user.role}
                        </p>
                      </div>
                      <button
                        onClick={() => handleApproveUser(user.id)}
                        style={{
                          background: '#4caf50',
                          color: 'white',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.background = '#45a049'}
                        onMouseOut={(e) => e.currentTarget.style.background = '#4caf50'}
                      >
                        <Check size={18} /> Approve
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div style={{ background: 'var(--secondary-color)', padding: '30px', borderRadius: '12px', marginBottom: '30px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <Send size={24} color="var(--primary-color)" />
                <h2 style={{ margin: 0 }}>Send Notifications</h2>
              </div>

              <div style={{ display: 'grid', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                    Recipient Type
                  </label>
                  <select
                    value={notificationForm.recipientType}
                    onChange={(e) => setNotificationForm({ ...notificationForm, recipientType: e.target.value, selectedValue: '' })}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '2px solid var(--primary-color)',
                      background: 'var(--secondary-color)',
                      color: 'var(--text-color)',
                      fontSize: '1rem',
                      boxSizing: 'border-box'
                    }}
                  >
                    <option value="all">All Users</option>
                    <option value="judges">All Judges</option>
                    <option value="organizers">All Organizers</option>
                    <option value="team_leaders">All Team Leaders</option>
                    <option value="players">All Players</option>
                    <option value="viewers">All Viewers</option>
                    <option value="username">Specific User (by username)</option>
                  </select>
                </div>

                {notificationForm.recipientType === 'username' && (
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                      Username
                    </label>
                    <input
                      type="text"
                      value={notificationForm.selectedValue}
                      onChange={(e) => setNotificationForm({ ...notificationForm, selectedValue: e.target.value })}
                      placeholder="Enter username"
                      style={{
                        width: '100%',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                    Message
                  </label>
                  <textarea
                    value={notificationForm.message}
                    onChange={(e) => setNotificationForm({ ...notificationForm, message: e.target.value })}
                    placeholder="Enter notification message..."
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '2px solid var(--primary-color)',
                      background: 'var(--secondary-color)',
                      color: 'var(--text-color)',
                      fontSize: '1rem',
                      minHeight: '100px',
                      fontFamily: 'inherit',
                      boxSizing: 'border-box',
                      resize: 'vertical'
                    }}
                  />
                </div>

                <button
                  onClick={handleSendNotification}
                  style={{
                    background: 'var(--primary-color)',
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = 'rgba(7, 100, 241, 0.9)'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'var(--primary-color)'}
                >
                  Send Notification
                </button>
              </div>
            </div>
          )}

          {/* Sports Tab */}
          {activeTab === 'sports' && (
            <div style={{ background: 'var(--secondary-color)', padding: '30px', borderRadius: '12px', marginBottom: '30px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <Sparkles size={24} color="var(--primary-color)" />
                <h2 style={{ margin: 0 }}>Sports Management</h2>
              </div>

              <div style={{ display: 'grid', gap: '16px', marginBottom: '30px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                    Sport Name
                  </label>
                  <input
                    type="text"
                    value={sportForm.name}
                    onChange={(e) => setSportForm({ ...sportForm, name: e.target.value })}
                    placeholder="Enter sport name"
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '2px solid var(--primary-color)',
                      background: 'var(--secondary-color)',
                      color: 'var(--text-color)',
                      fontSize: '1rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={sportForm.is_team_sport}
                      onChange={(e) => setSportForm({ ...sportForm, is_team_sport: e.target.checked })}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <span style={{ fontWeight: '600' }}>Team Sport</span>
                  </label>
                  <p style={{ margin: '8px 0 0 0', fontSize: '0.9rem', color: '#999' }}>
                    {sportForm.is_team_sport ? 'This is a team sport' : 'This is an individual sport'}
                  </p>
                </div>

                <button
                  onClick={handleCreateSport}
                  style={{
                    background: 'var(--primary-color)',
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = 'rgba(7, 100, 241, 0.9)'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'var(--primary-color)'}
                >
                  Create Sport
                </button>
              </div>

              <h3 style={{ marginTop: '30px', marginBottom: '16px' }}>Existing Sports</h3>
              <div style={{ display: 'grid', gap: '12px' }}>
                {sports.map(sport => (
                  <div
                    key={sport.id}
                    style={{
                      background: 'rgba(7, 100, 241, 0.05)',
                      border: '1px solid rgba(7, 100, 241, 0.2)',
                      padding: '16px',
                      borderRadius: '8px'
                    }}
                  >
                    <p style={{ margin: '0 0 4px 0', fontWeight: '600' }}>{sport.name}</p>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#999' }}>
                      Type: {sport.is_team_sport ? 'Team Sport' : 'Individual Sport'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
