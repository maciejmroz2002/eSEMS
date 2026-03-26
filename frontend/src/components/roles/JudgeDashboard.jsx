import React, { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';
import '../../styles/Dashboard.css';

export default function JudgeDashboard({ user }) {
  const [allMatches, setAllMatches] = useState([]);
  const [matches, setMatches] = useState([]);
  const [events, setEvents] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [scores, setScores] = useState({});
  const [submitting, setSubmitting] = useState({});
  const [filterEvent, setFilterEvent] = useState('');
  const [filterTournament, setFilterTournament] = useState('');
  const [filterTeam, setFilterTeam] = useState('');
  const [searchText, setSearchText] = useState('');

  // Fetch matches with status "pending" and no scores
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('accessToken');
        
        // Fetch matches
        const matchesResponse = await fetch('http://localhost:8000/api/matches/?status=pending&limit=1000', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!matchesResponse.ok) throw new Error('Failed to fetch matches');
        const matchesData = await matchesResponse.json();
        const matchesList = matchesData.results || matchesData;
        
        // Filter: only matches without scores
        const pendingMatches = matchesList.filter(m => 
          m.t1_score === null && m.t2_score === null
        );
        
        setAllMatches(pendingMatches);
        
        // Fetch events
        const eventsResponse = await fetch('http://localhost:8000/api/events/?limit=1000', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (eventsResponse.ok) {
          const eventsData = await eventsResponse.json();
          setEvents(eventsData.results || eventsData);
        }
        
        // Fetch tournaments
        const tournamentsResponse = await fetch('http://localhost:8000/api/tournaments/?limit=1000', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (tournamentsResponse.ok) {
          const tournamentsData = await tournamentsResponse.json();
          setTournaments(tournamentsData.results || tournamentsData);
        }
        
        // Fetch teams
        const teamsResponse = await fetch('http://localhost:8000/api/teams/?limit=1000', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (teamsResponse.ok) {
          const teamsData = await teamsResponse.json();
          setTeams(teamsData.results || teamsData);
        }
        
        setError(null);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchData();
    }
  }, [user?.id]);

  // Apply filters
  useEffect(() => {
    let filtered = [...allMatches];
    
    if (filterTournament) {
      filtered = filtered.filter(m => m.tournament === parseInt(filterTournament));
    }
    
    if (filterEvent) {
      const selectedEvent = events.find(e => e.id === parseInt(filterEvent));
      if (selectedEvent) {
        filtered = filtered.filter(m => m.tournament_name.toLowerCase().includes(selectedEvent.name.toLowerCase()));
      }
    }
    
    if (filterTeam) {
      filtered = filtered.filter(m => 
        m.team1 === parseInt(filterTeam) || m.team2 === parseInt(filterTeam)
      );
    }
    
    if (searchText) {
      const text = searchText.toLowerCase();
      filtered = filtered.filter(m => 
        m.team1_name.toLowerCase().includes(text) ||
        m.team2_name.toLowerCase().includes(text) ||
        m.tournament_name.toLowerCase().includes(text)
      );
    }
    
    setMatches(filtered);
  }, [filterEvent, filterTournament, filterTeam, searchText, allMatches, events]);

  const handleScoreChange = (matchId, team, value) => {
    const numValue = value ? parseInt(value) : null;
    setScores(prev => ({
      ...prev,
      [matchId]: {
        ...prev[matchId],
        [team]: numValue
      }
    }));
  };

  const handleSubmitScores = async (match) => {
    const matchScores = scores[match.id];
    if (!matchScores || matchScores.t1_score === null || matchScores.t2_score === null) {
      alert('Please enter scores for both teams');
      return;
    }

    try {
      setSubmitting(prev => ({ ...prev, [match.id]: true }));
      const token = localStorage.getItem('accessToken');
      
      const response = await fetch(`http://localhost:8000/api/matches/${match.id}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          t1_score: matchScores.t1_score,
          t2_score: matchScores.t2_score
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to submit scores');
      }

      const updatedMatch = await response.json();
      
      // Send notification to organizer
      try {
        const token = localStorage.getItem('accessToken');
        
        // Fetch tournament details to get organizer info
        const tournamentResponse = await fetch(`http://localhost:8000/api/tournaments/${match.tournament}/`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (tournamentResponse.ok) {
          const tournamentData = await tournamentResponse.json();
          if (tournamentData.organizer) {
            await fetch('http://localhost:8000/api/notifications/', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                user: tournamentData.organizer,
                title: 'Match Scores Submitted',
                message: `Match ${match.team1_name} vs ${match.team2_name} scores have been submitted: ${matchScores.t1_score} - ${matchScores.t2_score}`,
                type: 'info'
              })
            });
          }
        }
      } catch (notifErr) {
        console.error('Error sending notification:', notifErr);
      }

      // Remove from list
      setMatches(matches.filter(m => m.id !== match.id));
      // Clear scores
      setScores(prev => {
        const newScores = { ...prev };
        delete newScores[match.id];
        return newScores;
      });
      
      setError(null);
    } catch (err) {
      console.error('Error submitting scores:', err);
      alert('Error: ' + err.message);
    } finally {
      setSubmitting(prev => ({ ...prev, [match.id]: false }));
    }
  };

  return (
    <main className="dashboard-main">
      <div className="dashboard-container">
        {/* Header */}
        <div style={{
          marginTop: '20px',
          marginBottom: '30px',
          padding: '20px 30px',
          background: 'linear-gradient(135deg, var(--primary-color) 0%, rgba(7, 64, 241, 0.8) 100%)',
          borderRadius: '12px',
          border: 'none',
          boxShadow: '0 8px 24px rgba(7, 64, 241, 0.15)',
          color: 'white'
        }}>
          <h1 style={{ margin: '0 0 5px 0', fontSize: '2rem', fontWeight: '700', letterSpacing: '-0.5px' }}>
            Judge Dashboard
          </h1>
          <p style={{ margin: '0', fontSize: '0.95rem', opacity: 0.95, fontWeight: '500' }}>
            Score pending matches requiring verification
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div style={{
            padding: '15px',
            backgroundColor: '#f8d7da',
            border: '1px solid #f5c6cb',
            borderRadius: '6px',
            color: '#721c24',
            marginBottom: '20px'
          }}>
            {error}
          </div>
        )}

        {/* Main Layout - Sidebar + Content */}
        {!loading && (
          <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '25px', marginBottom: '40px' }}>
            {/* LEFT SIDEBAR - FILTERS */}
            <div style={{
              padding: '25px',
              backgroundColor: 'var(--primary-bg)',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
              height: 'fit-content',
              position: 'sticky',
              top: '100px'
            }}>
              <h3 style={{ margin: '0 0 20px 0', fontSize: '1.1rem', fontWeight: '600', color: 'var(--primary-color)' }}>
                Filters
              </h3>

              {/* Search */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--dark-text)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Search
                </label>
                <input
                  type="text"
                  placeholder="Teams or tournament..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '2px solid var(--primary-color)',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    backgroundColor: 'white',
                    color: 'var(--dark-text)',
                    fontWeight: '500',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Event Filter */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--dark-text)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Event
                </label>
                <select
                  value={filterEvent}
                  onChange={(e) => setFilterEvent(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '2px solid var(--primary-color)',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    backgroundColor: 'white',
                    color: 'var(--dark-text)',
                    fontWeight: '500',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">All Events</option>
                  {events.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>

              {/* Tournament Filter */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--dark-text)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Tournament
                </label>
                <select
                  value={filterTournament}
                  onChange={(e) => setFilterTournament(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '2px solid var(--primary-color)',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    backgroundColor: 'white',
                    color: 'var(--dark-text)',
                    fontWeight: '500',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">All Tournaments</option>
                  {tournaments.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              {/* Team Filter */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--dark-text)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Team
                </label>
                <select
                  value={filterTeam}
                  onChange={(e) => setFilterTeam(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '2px solid var(--primary-color)',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    backgroundColor: 'white',
                    color: 'var(--dark-text)',
                    fontWeight: '500',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">All Teams</option>
                  {teams.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              {/* Clear Filters */}
              {(searchText || filterEvent || filterTournament || filterTeam) && (
                <button
                  onClick={() => {
                    setSearchText('');
                    setFilterEvent('');
                    setFilterTournament('');
                    setFilterTeam('');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: 'var(--primary-color)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: '600'
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>

            {/* RIGHT CONTENT - MATCHES LIST */}
            <div style={{ minWidth: '50vw' }}>
            {matches.length > 0 ? (
              matches.map(match => (
              <div
                key={match.id}
                style={{
                  padding: '25px',
                  backgroundColor: 'var(--primary-bg)',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                  marginBottom: '20px'
                }}
              >
                {/* Tournament and Match Info */}
                <div style={{ marginBottom: '15px' }}>
                  <p style={{ margin: '0 0 5px 0', fontSize: '0.85rem', color: '#666', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {match.tournament_name}
                  </p>
                  <h3 style={{ margin: '0', fontSize: '1.1rem', color: 'var(--dark-text)' }}>
                    {match.team1_name} vs {match.team2_name}
                  </h3>
                </div>

                {/* Score Input Section */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  gap: '15px',
                  alignItems: 'center',
                  marginBottom: '20px',
                  padding: '20px',
                  backgroundColor: 'rgba(7, 64, 241, 0.05)',
                  borderRadius: '8px'
                }}>
                  {/* Team 1 */}
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: '0 0 8px 0', fontSize: '0.85rem', color: '#666', fontWeight: '600' }}>
                      {match.team1_name}
                    </p>
                    <input
                      type="number"
                      min="0"
                      max="999"
                      value={scores[match.id]?.t1_score ?? ''}
                      onChange={(e) => handleScoreChange(match.id, 't1_score', e.target.value)}
                      placeholder="Score"
                      style={{
                        width: '100%',
                        padding: '12px',
                        fontSize: '1.5rem',
                        fontWeight: '700',
                        textAlign: 'center',
                        border: '2px solid var(--primary-color)',
                        borderRadius: '6px',
                        backgroundColor: 'white',
                        color: 'var(--dark-text)'
                      }}
                    />
                  </div>

                  {/* VS */}
                  <div style={{ fontSize: '1.3rem', fontWeight: '700', color: '#999' }}>
                    VS
                  </div>

                  {/* Team 2 */}
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: '0 0 8px 0', fontSize: '0.85rem', color: '#666', fontWeight: '600' }}>
                      {match.team2_name}
                    </p>
                    <input
                      type="number"
                      min="0"
                      max="999"
                      value={scores[match.id]?.t2_score ?? ''}
                      onChange={(e) => handleScoreChange(match.id, 't2_score', e.target.value)}
                      placeholder="Score"
                      style={{
                        width: '100%',
                        padding: '12px',
                        fontSize: '1.5rem',
                        fontWeight: '700',
                        textAlign: 'center',
                        border: '2px solid var(--primary-color)',
                        borderRadius: '6px',
                        backgroundColor: 'white',
                        color: 'var(--dark-text)'
                      }}
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  onClick={() => handleSubmitScores(match)}
                  disabled={submitting[match.id] || !scores[match.id]?.t1_score !== !scores[match.id]?.t2_score}
                  style={{
                    width: '100%',
                    padding: '12px',
                    backgroundColor: submitting[match.id] ? '#ccc' : 'var(--primary-color)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: submitting[match.id] ? 'not-allowed' : 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => !submitting[match.id] && (e.target.style.backgroundColor = 'rgba(7, 64, 241, 0.9)')}
                  onMouseLeave={(e) => !submitting[match.id] && (e.target.style.backgroundColor = 'var(--primary-color)')}
                >
                  <Check size={18} />
                  {submitting[match.id] ? 'Submitting...' : 'Submit Scores'}
                </button>
              </div>
            ))
            ) : (
              <div style={{
                padding: '30px 20px',
                backgroundColor: 'var(--primary-bg)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                textAlign: 'center'
              }}>
                <h3 style={{ color: 'var(--primary-color)', marginBottom: '8px', fontSize: '1rem' }}>No matches found</h3>
                <p style={{ color: 'var(--dark-text)', margin: 0, fontSize: '0.9rem' }}>Try adjusting your filters.</p>
              </div>
            )}
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--dark-text)' }}>
            <p>Loading matches...</p>
          </div>
        ) : !loading && allMatches.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            backgroundColor: 'var(--primary-bg)',
            borderRadius: '12px',
            border: '1px solid var(--border-color)'
          }}>
            <h2 style={{ color: 'var(--primary-color)', marginBottom: '10px' }}>✓ All Caught Up!</h2>
            <p style={{ color: 'var(--dark-text)' }}>There are no pending matches to score.</p>
          </div>
        ) : null}
      </div>
    </main>
  );
}
