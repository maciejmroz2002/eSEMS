import React, { useState, useEffect } from 'react';
import { Settings, Calendar, Plus, Trash2, Check, Edit2 } from 'lucide-react';
import '../../styles/Dashboard.css';

export default function TeamLeaderDashboard({ user, onTournamentSelect }) {
  // State management
  const [events, setEvents] = useState([]);
  const [sports, setSports] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [matches, setMatches] = useState([]);
  const [standings, setStandings] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [currentTournamentPage, setCurrentTournamentPage] = useState(1);
  const [currentMatchPage, setCurrentMatchPage] = useState(1);
  const [currentFilter, setCurrentFilter] = useState('all');
  const [highlightedEvent, setHighlightedEvent] = useState(null);
  const [_highlightedTournament, setHighlightedTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [registrationError, setRegistrationError] = useState(null);
  const [registrationsDropdownOpen, setRegistrationsDropdownOpen] = useState(false);
  const [viewMode, setViewMode] = useState('team-leader'); // 'team-leader' or 'player'
  const [team, setTeam] = useState(null);
  const [rosterMembers, setRosterMembers] = useState([]);
  const [teamRegistrations, setTeamRegistrations] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [teamRegistrationsLoading, setTeamRegistrationsLoading] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [jerseyEdits, setJerseyEdits] = useState({});
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [editingSport, setEditingSport] = useState(false);
  const [newSport, setNewSport] = useState('');

  const itemsPerPage = 12;
  const tournamentsPerPage = 4;
  const matchesPerPage = 3;

  // Fetch events, sports, and tournaments from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch events (with large limit to get all events)
        const eventsResponse = await fetch('http://localhost:8000/api/events/?limit=1000');
        if (!eventsResponse.ok) throw new Error('Failed to fetch events');
        const eventsData = await eventsResponse.json();
        
        // Fetch sports (with large limit to get all sports)
        const sportsResponse = await fetch('http://localhost:8000/api/sports/?limit=1000');
        if (!sportsResponse.ok) throw new Error('Failed to fetch sports');
        const sportsData = await sportsResponse.json();
        
        // Fetch tournaments (with large limit to get all tournaments)
        const tournamentsResponse = await fetch('http://localhost:8000/api/tournaments/?limit=1000');
        if (!tournamentsResponse.ok) throw new Error('Failed to fetch tournaments');
        const tournamentsData = await tournamentsResponse.json();
        
        // Fetch matches (paginated - need to get all pages)
        let allMatches = [];
        let nextUrl = 'http://localhost:8000/api/matches/?limit=1000';
        while (nextUrl) {
          const matchesResponse = await fetch(nextUrl);
          if (!matchesResponse.ok) throw new Error('Failed to fetch matches');
          const matchesData = await matchesResponse.json();
          allMatches = allMatches.concat(matchesData.results || matchesData);
          nextUrl = matchesData.next;
        }

        // Fetch standings (paginated - need to get all pages)
        let allStandings = [];
        let standingsNextUrl = 'http://localhost:8000/api/standings/?limit=1000';
        let standingsPageCount = 0;
        while (standingsNextUrl) {
          const standingsResponse = await fetch(standingsNextUrl);
          if (!standingsResponse.ok) throw new Error('Failed to fetch standings');
          const standingsData = await standingsResponse.json();
          allStandings = allStandings.concat(standingsData.results || standingsData);
          standingsNextUrl = standingsData.next;
          standingsPageCount++;
          console.log(`Fetched standings page ${standingsPageCount}, total so far: ${allStandings.length}`);
        }
        console.log('Total standings fetched:', allStandings.length);
        
        setEvents(eventsData.results || eventsData);
        setSports(sportsData.results || sportsData);
        setTournaments(tournamentsData.results || tournamentsData);
        setMatches(allMatches);
        setStandings(allStandings);
        
        // Tournaments will be set by useEffect when event is selected
        
        setError(null);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Fetch player registrations (including team registrations if player is in a team)
  useEffect(() => {
    if (!user?.id) return;
    
    const fetchRegistrations = async () => {
      try {
        setRegistrationLoading(true);
        const response = await fetch(`http://localhost:8000/api/registrations/?limit=1000`);
        if (!response.ok) throw new Error('Failed to fetch registrations');
        const data = await response.json();
        const allRegsList = data.results || data;
        
        // Get player's own registrations
        const userRegs = allRegsList.filter(r => r.user === user.id);
        
        // If player is in a team, also get team registrations
        if (team?.id) {
          // Find team leader in roster members
          const teamLeaderPlayer = rosterMembers.find(m => m.team === team.id);
          if (teamLeaderPlayer) {
            // Get registrations by team leader for their team
            const teamRegs = allRegsList.filter(r => r.user === teamLeaderPlayer.user && r.event);
            // Combine and deduplicate
            const combinedRegs = [...userRegs];
            teamRegs.forEach(teamReg => {
              if (!combinedRegs.find(ur => ur.event === teamReg.event)) {
                combinedRegs.push(teamReg);
              }
            });
            setRegistrations(combinedRegs);
          } else {
            setRegistrations(userRegs);
          }
        } else {
          setRegistrations(userRegs);
        }
        setRegistrationError(null);
      } catch (err) {
        console.error('Error fetching registrations:', err);
        setRegistrationError(err.message);
      } finally {
        setRegistrationLoading(false);
      }
    };

    fetchRegistrations();
  }, [user?.id, team?.id, rosterMembers]);

  // Fetch user's team and roster
  useEffect(() => {
    if (!user?.id) return;
    
    const fetchTeamData = async () => {
      try {
        setRosterLoading(true);
        const token = localStorage.getItem('accessToken');
        
        // Fetch players for current user
        const playersResponse = await fetch(`http://localhost:8000/api/players/?user=${user.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!playersResponse.ok) throw new Error('Failed to fetch players');
        const playersData = await playersResponse.json();
        const userPlayers = playersData.results || playersData;
        
        if (userPlayers.length === 0) {
          console.log('User is not a member of any team');
          setTeam(null);
          setRosterMembers([]);
          return;
        }
        
        // Get the user's team (team leader should have a player record in their team)
        const userTeamId = userPlayers[0].team;
        
        // Fetch team details
        const teamResponse = await fetch(`http://localhost:8000/api/teams/${userTeamId}/`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!teamResponse.ok) throw new Error('Failed to fetch team details');
        const teamData = await teamResponse.json();
        
        setTeam(teamData);
        
        // Fetch all players in this team
        const teamPlayersResponse = await fetch(`http://localhost:8000/api/players/?team=${userTeamId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!teamPlayersResponse.ok) throw new Error('Failed to fetch team players');
        const teamPlayersData = await teamPlayersResponse.json();
        const teamPlayers = teamPlayersData.results || teamPlayersData;
        
        setRosterMembers(teamPlayers);
      } catch (err) {
        console.error('Error fetching team data:', err);
      } finally {
        setRosterLoading(false);
      }
    };

    fetchTeamData();
  }, [user?.id]);

  // Fetch team event registrations
  useEffect(() => {
    if (!team?.id || !user?.id) return;
    
    const fetchTeamRegistrations = async () => {
      try {
        setTeamRegistrationsLoading(true);
        const response = await fetch(`http://localhost:8000/api/registrations/?limit=1000`);
        if (response.ok) {
          const data = await response.json();
          const allRegsList = data.results || data;
          // Filter to registrations where the current user (team leader) registered their team
          const teamRegs = allRegsList.filter(r => r.user === user.id && r.event);
          setTeamRegistrations(teamRegs);
        }
      } catch (err) {
        console.error('Error fetching team registrations:', err);
      } finally {
        setTeamRegistrationsLoading(false);
      }
    };

    fetchTeamRegistrations();
  }, [team?.id, user?.id]);

  // Filter events by sport - team leaders only see their team's sport events
  const getFilteredEvents = () => {
    // If team data is loaded, only show events for that team's sport
    if (team?.sport_name) {
      return events.filter(e => {
        const eventSport = typeof e.sport === 'string' ? e.sport : e.sport_name;
        return eventSport && eventSport.toLowerCase() === team.sport_name.toLowerCase();
      });
    }
    // If no team data yet, return empty
    return [];
  };

  const filteredEvents = getFilteredEvents();
  const totalPages = Math.ceil(filteredEvents.length / itemsPerPage);

  // Get events for current page
  const startIdx = (currentPage - 1) * itemsPerPage;
  const endIdx = startIdx + itemsPerPage;
  const eventsOnPage = filteredEvents.slice(startIdx, endIdx);

  // Initialize highlighted event
  useEffect(() => {
    if (eventsOnPage.length > 0 && !highlightedEvent) {
      setHighlightedEvent(eventsOnPage[0]);
    }
  }, [eventsOnPage, highlightedEvent]);

  const handleFilterChange = (sport) => {
    setCurrentFilter(sport);
    setCurrentPage(1);
    setHighlightedEvent(null);
  };

  const capitalizeFirst = (str) => {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  // Get registration status for an event
  const getRegistrationStatus = (eventId) => {
    const reg = registrations.find(r => r.event === eventId);
    return reg ? reg.status : null;
  };

  // Handle registration
  const handleRegister = async (eventId) => {
    if (!user?.id) {
      setRegistrationError('Please log in to register');
      return;
    }

    try {
      setRegistrationLoading(true);
      const token = localStorage.getItem('accessToken');
      const response = await fetch('http://localhost:8000/api/registrations/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          user: user.id,
          event: eventId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.non_field_errors?.[0] || 'Failed to register');
      }

      const newRegistration = await response.json();
      setRegistrations([...registrations, newRegistration]);
      setRegistrationError(null);

      // Send notifications to team members and event organizers
      try {
        // Get event details to find organizer
        const event = events.find(e => e.id === eventId);
        const eventOrganizerId = event?.organizer_id;

        // Get team member IDs
        const teamMemberIds = rosterMembers.map(m => m.user);
        
        // Create notifications for each team member
        for (const memberId of teamMemberIds) {
          await fetch('http://localhost:8000/api/notifications/', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              user: memberId,
              title: `Team Registration: ${team?.name}`,
              message: `Your team has been registered for the event: ${event?.name}. Status: Pending approval`,
              type: 'registration',
              related_id: newRegistration.id,
            }),
          });
        }

        // Create notification for event organizer
        if (eventOrganizerId) {
          await fetch('http://localhost:8000/api/notifications/', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              user: eventOrganizerId,
              title: `New Team Registration: ${team?.name}`,
              message: `Team ${team?.name} has registered for your event: ${event?.name}`,
              type: 'registration',
              related_id: newRegistration.id,
            }),
          });
        }
      } catch (notifErr) {
        console.error('Error sending notifications:', notifErr);
        // Don't fail the registration if notifications fail
      }
    } catch (err) {
      console.error('Error registering:', err);
      setRegistrationError(err.message);
    } finally {
      setRegistrationLoading(false);
    }
  };

  // Handle cancel registration
  const handleCancelRegistration = async (eventId) => {
    const reg = registrations.find(r => r.event === eventId);
    if (!reg) return;

    try {
      setRegistrationLoading(true);
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`http://localhost:8000/api/registrations/${reg.id}/`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to cancel registration');
      }

      setRegistrations(registrations.filter(r => r.id !== reg.id));
      setRegistrationError(null);
    } catch (err) {
      console.error('Error canceling registration:', err);
      setRegistrationError(err.message);
    } finally {
      setRegistrationLoading(false);
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    } catch {
      return dateString;
    }
  };

  const formatShortDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    } catch {
      return dateString;
    }
  };

  // Filter tournaments by selected event
  const tournamentsForEvent = highlightedEvent 
    ? tournaments.filter(t => t.event === highlightedEvent.id)
    : [];

  // Reset tournament pagination when event changes
  useEffect(() => {
    setCurrentTournamentPage(1);
    setCurrentMatchPage(1);
    const filtered = highlightedEvent 
      ? tournaments.filter(t => t.event === highlightedEvent.id)
      : [];
    if (filtered.length > 0) {
      setHighlightedTournament(filtered[0]);
    }
  }, [highlightedEvent, tournaments]);

  // Debug logging
  useEffect(() => {
    if (_highlightedTournament) {
      const matchesForTournament = matches.filter(m => m.tournament === _highlightedTournament.id);
      const standingsForTournament = standings.filter(s => s.tournament === _highlightedTournament.id);
      console.log('Tournament:', _highlightedTournament.id, _highlightedTournament.name);
      console.log('Matches for tournament:', matchesForTournament.length);
      console.log('Standings for tournament:', standingsForTournament.length);
      console.log('Total standings loaded:', standings.length);
      console.log('Sample standings:', standings.slice(0, 5).map(s => ({ id: s.id, tournament: s.tournament, team: s.team_name })));
    }
  }, [_highlightedTournament, matches, standings]);

  // Notify parent component of tournament selection
  useEffect(() => {
    if (onTournamentSelect) {
      onTournamentSelect(_highlightedTournament);
    }
  }, [_highlightedTournament, onTournamentSelect]);

  // Handle event click with scroll
  const handleEventClick = (event) => {
    setHighlightedEvent(event);
    // Scroll to tournament section after a brief delay for state update
    setTimeout(() => {
      const resultsSection = document.getElementById('results');
      if (resultsSection) {
        const offset = 90;
        window.scrollTo({
          top: resultsSection.offsetTop - offset,
          behavior: 'smooth',
        });
      }
    }, 100);
  };

  if (loading) {
    return (
      <main className="dashboard-main">
        <div className="dashboard-container">
          <p>Loading events...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="dashboard-main">
        <div className="dashboard-container">
          <p style={{ color: 'red' }}>Error: {error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-main">
      <div className="dashboard-container">
        
        {/* View Mode Toggle Switch */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '24px'
        }}>
          <div style={{
            display: 'flex',
            gap: '8px',
            backgroundColor: 'var(--primary-bg)',
            padding: '4px',
            borderRadius: '8px',
            border: '1px solid var(--border-color)'
          }}>
            <button
              onClick={() => setViewMode('team-leader')}
              style={{
                padding: '10px 16px',
                border: 'none',
                borderRadius: '6px',
                backgroundColor: viewMode === 'team-leader' ? 'var(--primary-color)' : 'transparent',
                color: viewMode === 'team-leader' ? 'white' : 'var(--dark-text)',
                cursor: 'pointer',
                fontWeight: viewMode === 'team-leader' ? '600' : '500',
                transition: 'all 0.2s ease',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Settings size={18} />
              Team Management
            </button>
            <button
              onClick={() => setViewMode('player')}
              style={{
                padding: '10px 16px',
                border: 'none',
                borderRadius: '6px',
                backgroundColor: viewMode === 'player' ? 'var(--primary-color)' : 'transparent',
                color: viewMode === 'player' ? 'white' : 'var(--dark-text)',
                cursor: 'pointer',
                fontWeight: viewMode === 'player' ? '600' : '500',
                transition: 'all 0.2s ease',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Calendar size={18} />
              Events
            </button>
          </div>
        </div>

        {/* Team Leader View */}
        {viewMode === 'team-leader' && (
          <>
            {/* Professional Team Header */}
            {team && (
              <div style={{
                marginTop: '20px',
                marginBottom: '25px',
                padding: '20px 30px',
                background: 'linear-gradient(135deg, var(--primary-color) 0%, rgba(7, 64, 241, 0.8) 100%)',
                borderRadius: '12px',
                border: 'none',
                boxShadow: '0 8px 24px rgba(7, 64, 241, 0.15)',
                color: 'white'
              }}>
                <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
                  <h1 style={{ margin: '0 0 5px 0', fontSize: '2rem', fontWeight: '700', letterSpacing: '-0.5px' }}>
                    {team.name}
                  </h1>
                  <p style={{ margin: '0 0 15px 0', fontSize: '0.95rem', opacity: 0.95, fontWeight: '500' }}>
                    Team Management Dashboard
                  </p>
                  
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '15px',
                    marginTop: '10px'
                  }}>
                    <div style={{
                      padding: '16px',
                      backgroundColor: 'rgba(255, 255, 255, 0.15)',
                      borderRadius: '8px',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.2)'
                    }}>
                      <div style={{ fontSize: '0.85rem', opacity: 0.9, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Members</div>
                      <div style={{ fontSize: '1.3rem', fontWeight: '600' }}>{rosterMembers.length}</div>
                    </div>
                    <div style={{
                      padding: '16px',
                      backgroundColor: 'rgba(255, 255, 255, 0.15)',
                      borderRadius: '8px',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                    onClick={() => { setEditingSport(true); setNewSport(team.sport || ''); }}
                    title="Click to change sport"
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)'}>
                      <div style={{ fontSize: '0.85rem', opacity: 0.9, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        Sport
                        {!editingSport && <Edit2 size={14} style={{ opacity: 0.7 }} />}
                      </div>
                      {editingSport ? (
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <select
                            value={newSport}
                            onChange={(e) => setNewSport(e.target.value)}
                            style={{
                              flex: 1,
                              padding: '6px',
                              borderRadius: '4px',
                              border: 'none',
                              backgroundColor: 'white',
                              color: 'var(--dark-text)',
                              fontSize: '0.9rem'
                            }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <option value="">Select a sport</option>
                            {sports.map(sport => (
                              <option key={sport.id} value={sport.id}>
                                {sport.name}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (newSport) {
                                try {
                                  const token = localStorage.getItem('accessToken');
                                  const response = await fetch(`http://localhost:8000/api/teams/${team.id}/`, {
                                    method: 'PATCH',
                                    headers: {
                                      'Content-Type': 'application/json',
                                      'Authorization': `Bearer ${token}`
                                    },
                                    body: JSON.stringify({
                                      sport: newSport
                                    })
                                  });
                                  if (response.ok) {
                                    const updatedTeam = await response.json();
                                    setTeam(updatedTeam);
                                    setEditingSport(false);
                                    setNewSport('');
                                  } else {
                                    alert('Failed to update sport');
                                  }
                                } catch (err) {
                                  console.error('Error updating sport:', err);
                                  alert('Error updating sport');
                                }
                              }
                            }}
                            style={{
                              padding: '6px 10px',
                              backgroundColor: '#28a745',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                          >
                            <Check size={16} />
                          </button>
                        </div>
                      ) : (
                        <div style={{ fontSize: '1.3rem', fontWeight: '600' }}>{team.sport_name || 'N/A'}</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Team Management Sections - Two Columns */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '25px',
              marginBottom: '40px',
              width: '100%'
            }}>
              {/* Team Members Section - Left */}
              <div style={{
                padding: '25px',
                backgroundColor: 'var(--primary-bg)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ color: 'var(--primary-color)', margin: 0, fontSize: '1.2rem', fontWeight: '600' }}>Team Members</h3>
                  <button
                    onClick={() => setShowAddMemberForm(!showAddMemberForm)}
                    style={{
                      padding: '6px 8px',
                      backgroundColor: 'transparent',
                      color: 'var(--primary-color)',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: '500',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(7, 64, 241, 0.1)'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                    title={showAddMemberForm ? 'Cancel' : 'Add member'}
                  >
                    {showAddMemberForm ? '✕' : <Plus size={18} />}
                  </button>
                </div>

                {showAddMemberForm && (
                  <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: 'var(--secondary-color)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                      <input
                        type="text"
                        placeholder="Member username..."
                        value={newMemberEmail}
                        onChange={(e) => setNewMemberEmail(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            document.querySelector('[data-add-member-btn]')?.click();
                          }
                        }}
                        style={{
                          flex: 1,
                          padding: '8px 12px',
                          border: '1px solid var(--border-color)',
                          borderRadius: '6px',
                          fontSize: '0.9rem'
                        }}
                        autoFocus
                      />
                      <button
                        data-add-member-btn
                        onClick={async () => {
                          if (!newMemberEmail.trim()) {
                            alert('Please enter a username');
                            return;
                          }
                          if (!team?.id) {
                            alert('Team not loaded. Please refresh the page.');
                            return;
                          }
                          try {
                            const token = localStorage.getItem('accessToken');
                            console.log('Adding member with username:', newMemberEmail);
                            const response = await fetch(`http://localhost:8000/api/teams/${team.id}/add_member/`, {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                              },
                              body: JSON.stringify({
                                username: newMemberEmail
                              })
                            });
                            console.log('Add member response status:', response.status);
                            if (response.ok) {
                              const newMember = await response.json();
                              setNewMemberEmail('');
                              setShowAddMemberForm(false);
                              // Refresh roster
                              const teamDetailsResponse = await fetch(`http://localhost:8000/api/teams/${team.id}/`, {
                                headers: { 'Authorization': `Bearer ${token}` }
                              });
                              if (teamDetailsResponse.ok) {
                                const teamDetails = await teamDetailsResponse.json();
                                setRosterMembers(teamDetails.players || []);
                              }
                              // Send notification to player
                              try {
                                await fetch('http://localhost:8000/api/notifications/', {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                  },
                                  body: JSON.stringify({
                                    user: newMember.user,
                                    title: 'Added to Team',
                                    message: `You have been added to team ${team.name}`,
                                    type: 'info'
                                  })
                                });
                              } catch (notifErr) {
                                console.error('Error sending notification:', notifErr);
                              }
                            } else {
                              const errorData = await response.json();
                              console.error('Add member error:', errorData);
                              alert(errorData.error || errorData.detail || JSON.stringify(errorData) || 'Failed to add member');
                            }
                          } catch (err) {
                            console.error('Error adding member:', err);
                            alert('Error adding member: ' + err.message);
                          }
                        }}
                        style={{
                          padding: '8px 16px',
                          backgroundColor: 'var(--primary-color)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          fontWeight: '500'
                        }}
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}

                {rosterLoading ? (
                  <p style={{ color: 'var(--dark-text)', textAlign: 'center', padding: '20px' }}>Loading team members...</p>
                ) : rosterMembers.length === 0 ? (
                  <p style={{ color: 'var(--dark-text)', textAlign: 'center', padding: '20px' }}>No team members yet</p>
                ) : (
                  <div style={{
                    marginTop: '15px'
                  }}>
                    <table style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '0.85rem',
                      minWidth: '550px'
                    }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                          <th style={{ textAlign: 'left', padding: '12px', color: 'var(--primary-color)', fontWeight: '600' }}>Username</th>
                          <th style={{ textAlign: 'center', padding: '12px', color: 'var(--primary-color)', fontWeight: '600' }}>Jersey #</th>
                          <th style={{ textAlign: 'center', padding: '12px', color: 'var(--primary-color)', fontWeight: '600', width: '100px', minWidth: '100px' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rosterMembers.map((member) => (
                          <tr key={member.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '12px', color: 'var(--dark-text)' }}>
                              {member.username || 'Unknown User'}
                            </td>
                            <td style={{ textAlign: 'center', padding: '12px' }}>
                              <input
                                type="number"
                                min="1"
                                max="99"
                                value={jerseyEdits[member.id] ?? member.jersey_number ?? ''}
                                onChange={(e) => setJerseyEdits({ ...jerseyEdits, [member.id]: e.target.value ? parseInt(e.target.value) : '' })}
                                style={{
                                  width: '50px',
                                  padding: '6px',
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '4px',
                                  textAlign: 'center',
                                  backgroundColor: jerseyEdits[member.id] !== undefined && jerseyEdits[member.id] !== member.jersey_number ? 'var(--primary-color)' : 'transparent',
                                  color: jerseyEdits[member.id] !== undefined && jerseyEdits[member.id] !== member.jersey_number ? 'white' : 'var(--dark-text)',
                                  fontSize: '0.85rem'
                                }}
                              />
                            </td>
                            <td style={{ textAlign: 'center', padding: '12px' }}>
                              {jerseyEdits[member.id] !== undefined && jerseyEdits[member.id] !== member.jersey_number && (
                                <button
                                  onClick={async () => {
                                    try {
                                      const token = localStorage.getItem('accessToken');
                                      const response = await fetch(`http://localhost:8000/api/teams/${team.id}/update_member_jersey/`, {
                                        method: 'POST',
                                        headers: {
                                          'Content-Type': 'application/json',
                                          'Authorization': `Bearer ${token}`
                                        },
                                        body: JSON.stringify({
                                          player_id: member.id,
                                          jersey_number: jerseyEdits[member.id] || null
                                        })
                                      });
                                      if (response.ok) {
                                        const updated = await response.json();
                                        setRosterMembers(rosterMembers.map(m => m.id === member.id ? updated : m));
                                        setJerseyEdits({ ...jerseyEdits, [member.id]: undefined });
                                        // Send notification to player
                                        try {
                                          const notifResponse = await fetch('http://localhost:8000/api/notifications/', {
                                            method: 'POST',
                                            headers: {
                                              'Content-Type': 'application/json',
                                              'Authorization': `Bearer ${token}`
                                            },
                                            body: JSON.stringify({
                                              user: member.user,
                                              title: 'Jersey Number Updated',
                                              message: `Your jersey number has been changed to ${jerseyEdits[member.id]} in ${team.name}`,
                                              type: 'jersey_update'
                                            })
                                          });
                                          if (!notifResponse.ok) {
                                            console.error('Failed to send notification');
                                          }
                                        } catch (notifErr) {
                                          console.error('Error sending notification:', notifErr);
                                        }
                                      } else {
                                        const errorData = await response.json();
                                        alert(errorData.error || 'Failed to update jersey number');
                                      }
                                    } catch (err) {
                                      console.error('Error updating jersey:', err);
                                      alert('Error updating jersey number');
                                    }
                                  }}
                                  style={{
                                    padding: '4px 6px',
                                    backgroundColor: 'transparent',
                                    color: '#28a745',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem',
                                    marginRight: '4px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    transition: 'all 0.2s ease'
                                  }}
                                  onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(40, 167, 69, 0.1)'}
                                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                  title="Save jersey number"
                                >
                                  <Check size={14} />
                                </button>
                              )}
                              {member.user !== user?.id && (
                                <button
                                  onClick={async () => {
                                    if (window.confirm(`Remove ${member.username}?`)) {
                                      try {
                                        const token = localStorage.getItem('accessToken');
                                        const response = await fetch(`http://localhost:8000/api/teams/${team.id}/remove_member/`, {
                                          method: 'POST',
                                          headers: {
                                            'Content-Type': 'application/json',
                                            'Authorization': `Bearer ${token}`
                                          },
                                          body: JSON.stringify({
                                            player_id: member.id
                                          })
                                        });
                                        if (response.ok) {
                                          setRosterMembers(rosterMembers.filter(m => m.id !== member.id));
                                          // Send notification to player
                                          try {
                                            await fetch('http://localhost:8000/api/notifications/', {
                                              method: 'POST',
                                              headers: {
                                                'Content-Type': 'application/json',
                                                'Authorization': `Bearer ${token}`
                                              },
                                              body: JSON.stringify({
                                                user: member.user,
                                                title: 'Removed from Team',
                                                message: `You have been removed from team ${team.name}`,
                                                type: 'warning'
                                              })
                                            });
                                          } catch (notifErr) {
                                            console.error('Error sending notification:', notifErr);
                                          }
                                        } else {
                                          const errorData = await response.json();
                                          alert(errorData.error || 'Failed to remove member');
                                        }
                                      } catch (err) {
                                        console.error('Error removing member:', err);
                                        alert('Error removing member');
                                      }
                                    }
                                  }}
                                  style={{
                                    padding: '4px 6px',
                                    backgroundColor: 'transparent',
                                    color: '#dc3545',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    transition: 'all 0.2s ease'
                                  }}
                                  onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(220, 53, 69, 0.1)'}
                                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                  title="Remove member"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Team Registrations Section - Right */}
              <div style={{
                padding: '25px',
                backgroundColor: 'var(--primary-bg)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
              }}>
                <h3 style={{ color: 'var(--primary-color)', marginBottom: '20px', margin: 0, fontSize: '1.2rem', fontWeight: '600', marginBottom: '20px' }}>Team Registrations</h3>

                {teamRegistrationsLoading ? (
                  <p style={{ color: 'var(--dark-text)', textAlign: 'center', padding: '20px' }}>Loading registrations...</p>
                ) : teamRegistrations.length === 0 ? (
                  <p style={{ color: 'var(--dark-text)', textAlign: 'center', padding: '20px' }}>No team registrations yet</p>
                ) : (
                  <div style={{
                    overflowX: 'auto'
                  }}>
                    <table style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '0.85rem'
                    }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                          <th style={{ textAlign: 'left', padding: '12px', color: 'var(--primary-color)', fontWeight: '600' }}>Event</th>
                          <th style={{ textAlign: 'center', padding: '12px', color: 'var(--primary-color)', fontWeight: '600' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teamRegistrations.map((reg) => (
                          <tr key={reg.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '12px', color: 'var(--dark-text)', fontSize: '0.85rem' }}>
                              {reg.event_name || 'Unknown Event'}
                            </td>
                            <td style={{ textAlign: 'center', padding: '12px' }}>
                              <span style={{
                                padding: '4px 10px',
                                borderRadius: '4px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                backgroundColor: reg.status === 'approved' ? '#28a745' : reg.status === 'pending' ? '#ffc107' : '#dc3545',
                                color: reg.status === 'pending' ? '#333' : 'white',
                                display: 'inline-block'
                              }}>
                                {reg.status.charAt(0).toUpperCase() + reg.status.slice(1)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Player View */}
        {viewMode === 'player' && (
          <>
            {/* Registered Events Dropdown */}
            {registrations.length > 0 && (
              <div className="registered-events-dropdown-container">
                <button
                  className="registered-events-toggle"
                  onClick={() => setRegistrationsDropdownOpen(!registrationsDropdownOpen)}
                >
                  <span>My Team Registrations ({registrations.length})</span>
                  <span className={`toggle-icon ${registrationsDropdownOpen ? 'open' : ''}`}>▼</span>
                </button>
                
                {registrationsDropdownOpen && (
                  <div className="registered-events-list">
                    {registrations.map((reg) => {
                      const event = events.find(e => e.id === reg.event);
                      const getStatusColor = () => {
                        if (reg.status === 'approved') return '#28a745';
                        if (reg.status === 'rejected') return '#dc3545';
                        if (reg.status === 'pending') return '#ffc107';
                        return '#e0e0e0';
                      };
                      const getStatusLabel = () => {
                        if (reg.status === 'approved') return '✓ Approved';
                        if (reg.status === 'rejected') return '✗ Rejected';
                        if (reg.status === 'pending') return '⏱ Pending';
                        return 'N/A';
                      };
                      
                      if (event) {
                        return (
                          <div 
                            key={reg.id}
                            className="registered-event-item"
                            onClick={() => {
                              handleEventClick(event);
                              setRegistrationsDropdownOpen(false);
                            }}
                          >
                            <div className="event-item-info">
                              <div className="event-item-name">{event.name}</div>
                              <div className="event-item-date">{formatDate(event.date)}</div>
                            </div>
                            <div 
                              className="event-status-badge"
                              style={{ backgroundColor: getStatusColor() }}
                              title={reg.status}
                            >
                              {getStatusLabel()}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                )}
              </div>
            )}
        
        {/* Filter Bar */}
        <div className="filters-bar" id="events">
          <div className="filter-group">
            {team?.sport_name ? (
              <>
                <button 
                  className="filter-btn active"
                  disabled
                  style={{ opacity: 1, cursor: 'default' }}
                >
                  {team.sport_name} Events <span className="league-count">{getFilteredEvents().length}</span>
                </button>
              </>
            ) : (
              <button 
                className="filter-btn"
                disabled
              >
                Loading team data...
              </button>
            )}
          </div>
        </div>

        {/* Main Grid: Highlight Card + Matches Grid */}
        <div className="dashboard-grid">
          
          {/* Left: Highlight Card */}
          <div className="highlight-card" id="highlight-card">
            <div className="highlight-content">
              <div className="teams-vs">
                <h2>{highlightedEvent ? capitalizeFirst(highlightedEvent.sport_name || highlightedEvent.sport) : 'Event'}</h2>
              </div>
              
              <h1 id="hl-name" className="event-name">
                {highlightedEvent?.name || 'Select an event'}
              </h1>

              <div className="match-meta">
                <div><strong>Date:</strong> {highlightedEvent ? formatDate(highlightedEvent.date) : 'N/A'}</div>
                <div><strong>Location:</strong> {highlightedEvent?.location || 'N/A'}</div>
                {highlightedEvent?.time && <div><strong>Time:</strong> {highlightedEvent.time}</div>}
                {highlightedEvent?.category && <div><strong>Category:</strong> {highlightedEvent.category}</div>}
              </div>

              {/* Registration Section */}
              {highlightedEvent && (
                <div className="registration-section" style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #ddd' }}>
                  {(() => {
                    const status = getRegistrationStatus(highlightedEvent.id);
                    
                    if (status === 'pending') {
                      return (
                        <div style={{
                          backgroundColor: '#f6f5ca',
                          color: '#6e6a56',
                          padding: '12px 16px',
                          borderRadius: '4px',
                          textAlign: 'center',
                          fontSize: '0.9rem'
                        }}>
                          ⏱ Pending Approval
                        </div>
                      );
                    } else if (status === 'approved') {
                      return (
                        <div style={{
                          backgroundColor: '#d4edda',
                          color: '#155724',
                          padding: '12px 16px',
                          borderRadius: '4px',
                          textAlign: 'center',
                          fontSize: '0.9rem',
                          border: '1px solid #c3e6cb'
                        }}>
                          ✓ Registered
                        </div>
                      );
                    } else if (status === 'rejected') {
                      return (
                        <div style={{
                          backgroundColor: '#f8d7da',
                          color: '#721c24',
                          padding: '12px 16px',
                          borderRadius: '4px',
                          textAlign: '0.9rem',
                          border: '1px solid #f5c6cb'
                        }}>
                          ✗ Registration Denied
                        </div>
                      );
                    } else {
                      // Not registered
                      return (
                        <button
                          onClick={() => handleRegister(highlightedEvent.id)}
                          disabled={registrationLoading}
                          style={{
                            width: '100%',
                            padding: '12px 16px',
                            backgroundColor: '#007bff',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: registrationLoading ? 'not-allowed' : 'pointer',
                            fontSize: '1rem',
                            fontWeight: '500',
                            opacity: registrationLoading ? 0.6 : 1,
                          }}
                        >
                          {registrationLoading ? 'Registering...' : 'Register Team for Event'}
                        </button>
                      );
                    }
                  })()}
                  {registrationError && (
                    <div style={{
                      marginTop: '10px',
                      padding: '8px 12px',
                      backgroundColor: '#f8d7da',
                      color: '#721c24',
                      borderRadius: '4px',
                      fontSize: '0.85rem'
                    }}>
                      {registrationError}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Matches Grid */}
          <div className="right-panel">
            <div className="matches-grid-container" id="matchesGrid">
              {eventsOnPage.map((event) => {
                const registrationStatus = getRegistrationStatus(event.id);
                const getStatusColor = () => {
                  if (registrationStatus === 'approved') return '#28a745';
                  if (registrationStatus === 'rejected') return '#dc3545';
                  if (registrationStatus === 'pending') return '#ffc107';
                  return '#e0e0e0';
                };
                return (
                  <div
                    key={event.id}
                    className={`match-tile ${highlightedEvent?.id === event.id ? 'active' : ''}`}
                    onClick={() => handleEventClick(event)}
                  >
                    <div className="tile-tag">{capitalizeFirst(event.sport_name || event.sport)}</div>
                    <div className="tile-teams">{event.name}</div>
                    <div>
                      <div className="tile-arrow">{formatShortDate(event.date)}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="pagination" id="pagination">
              <button 
                className="page-btn" 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                &laquo;
              </button>
              <div id="pageButtons" className="page-buttons-group">
                {Array.from({ length: totalPages }, (_, i) => (
                  <button
                    key={i + 1}
                    className={`page-btn ${currentPage === i + 1 ? 'active' : ''}`}
                    onClick={() => setCurrentPage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button 
                className="page-btn" 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                &raquo;
              </button>
            </div>
          </div>
        </div>

        {/* Tournaments Section - Under Events */}
        {tournamentsForEvent.length > 0 && (
        <section className="results-hero" id="results">
          <div className="results-layout">
            
            <div className="hero-logo-area">
              <img src="/Logo.svg" alt="Championship Logo" className="big-logo-placeholder" />
            </div>

            <div className="hero-content">
            
            <div className="hero-header">
              <span className="section-label">TOURNAMENTS</span>
            </div>

            <div className="hero-scoreboard">
              <h1 className="big-score" id="heroScore" style={{
                fontSize: '3.5rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '100%'
              }}>
                {highlightedEvent?.name || 'No Event'}
              </h1>
            </div>

            {tournamentsForEvent.length > 0 && (
              <>
                <div className="results-carousel" id="resultsCarousel">
                  {tournamentsForEvent.slice(
                    (currentTournamentPage - 1) * tournamentsPerPage,
                    currentTournamentPage * tournamentsPerPage
                  ).map((tournament) => (
                    <div
                      key={tournament.id}
                      className={`mini-result-card ${_highlightedTournament?.id === tournament.id ? 'active' : ''}`}
                      onClick={() => setHighlightedTournament(tournament)}
                    >
                      <div className="mini-teams">{tournament.name}</div>
                    </div>
                  ))}
                </div>

                {tournamentsForEvent.length > tournamentsPerPage && (
                <div className="hero-pagination">
                  <button 
                    className="page-btn" 
                    onClick={() => setCurrentTournamentPage(p => Math.max(1, p - 1))}
                    disabled={currentTournamentPage === 1}
                  >
                    &laquo;
                  </button>
                  <div id="pageButtons" className="page-buttons-group">
                    {Array.from({ length: Math.ceil(tournamentsForEvent.length / tournamentsPerPage) }, (_, i) => (
                      <button
                        key={i + 1}
                        className={`page-btn ${currentTournamentPage === i + 1 ? 'active' : ''}`}
                        onClick={() => setCurrentTournamentPage(i + 1)}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <button 
                    className="page-btn" 
                    onClick={() => setCurrentTournamentPage(p => Math.min(Math.ceil(tournamentsForEvent.length / tournamentsPerPage), p + 1))}
                    disabled={currentTournamentPage === Math.ceil(tournamentsForEvent.length / tournamentsPerPage)}
                  >
                    &raquo;
                  </button>
                </div>
                )}
              </>
            )}

            {_highlightedTournament && (
              <>
                <div className="hero-header" style={{ marginTop: '40px' }}>
                  <span className="section-label">MATCHES</span>
                </div>

                {matches.filter(m => m.tournament === _highlightedTournament.id).length > 0 ? (
                  <>
                    <div className="results-carousel" id="matchesCarousel">
                      {matches.filter(m => m.tournament === _highlightedTournament.id).slice(
                        (currentMatchPage - 1) * matchesPerPage,
                        currentMatchPage * matchesPerPage
                      ).map((match) => (
                        <div
                          key={match.id}
                          className="mini-result-card matches-card"
                        >
                          <div className="match-content">
                            <div className="match-team">
                              <div className="team-name">{match.team1_name}</div>
                              {match.t1_score !== null && match.t2_score !== null ? (
                                <div className="team-score">{match.t1_score}</div>
                              ) : match.status === 'pending' ? (
                                <div className="match-status">Pending</div>
                              ) : (
                                <div className="match-status">Waiting</div>
                              )}
                            </div>
                            <div className="match-separator">vs</div>
                            <div className="match-team">
                              <div className="team-name">{match.team2_name}</div>
                              {match.t1_score !== null && match.t2_score !== null ? (
                                <div className="team-score">{match.t2_score}</div>
                              ) : match.status === 'pending' ? (
                                <div className="match-status">Pending</div>
                              ) : (
                                <div className="match-status">Waiting</div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {matches.filter(m => m.tournament === _highlightedTournament.id).length > matchesPerPage && (
                    <div className="hero-pagination">
                      <button 
                        className="page-btn" 
                        onClick={() => setCurrentMatchPage(p => Math.max(1, p - 1))}
                        disabled={currentMatchPage === 1}
                      >
                        &laquo;
                      </button>
                      <div id="pageButtons" className="page-buttons-group">
                        {Array.from({ length: Math.ceil(matches.filter(m => m.tournament === _highlightedTournament.id).length / matchesPerPage) }, (_, i) => (
                          <button
                            key={i + 1}
                            className={`page-btn ${currentMatchPage === i + 1 ? 'active' : ''}`}
                            onClick={() => setCurrentMatchPage(i + 1)}
                          >
                            {i + 1}
                          </button>
                        ))}
                      </div>
                      <button 
                        className="page-btn" 
                        onClick={() => setCurrentMatchPage(p => Math.min(Math.ceil(matches.filter(m => m.tournament === _highlightedTournament.id).length / matchesPerPage), p + 1))}
                        disabled={currentMatchPage === Math.ceil(matches.filter(m => m.tournament === _highlightedTournament.id).length / matchesPerPage)}
                      >
                        &raquo;
                      </button>
                    </div>
                    )}
                  </>
                ) : (
                  <div className="no-matches-message">
                    <p>No matches yet for this tournament</p>
                  </div>
                )}
              </>
            )}

          </div>
        </div>
      </section>
      )}

        {/* Standings Section - Under Tournaments */}
        {_highlightedTournament && (
        <section className="standings-section" id="standings">
          <div className="hero-header" style={{ marginTop: '40px' }}>
            <span className="section-label">{_highlightedTournament.name.toUpperCase()} - STANDINGS</span>
          </div>
          
          <div className="table-container">
            {standings.filter(s => s.tournament === _highlightedTournament.id).length > 0 ? (
              <table className="standings-table">
                <thead>
                  <tr>
                    <th>Position</th>
                    <th>Team</th>
                    <th>Matches</th>
                    <th>Wins</th>
                    <th>Losses</th>
                    <th>Points</th>
                  </tr>
                </thead>
                <tbody>
                  {standings
                    .filter(s => s.tournament === _highlightedTournament.id)
                    .sort((a, b) => b.points - a.points)
                    .map((standing, index) => (
                      <tr key={standing.id}>
                        <td>{index + 1}</td>
                        <td>{standing.team_name}</td>
                        <td>{standing.wins + standing.losses}</td>
                        <td>{standing.wins}</td>
                        <td>{standing.losses}</td>
                        <td>{standing.points}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            ) : (
              <div className="no-standings-message">
                <p>No standings data available for this tournament</p>
              </div>
            )}
          </div>
        </section>
        )}
          </>
        )}
      </div>
    </main>
  );
}
