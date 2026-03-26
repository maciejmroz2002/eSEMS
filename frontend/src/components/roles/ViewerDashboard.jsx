import React, { useState, useEffect } from 'react';

export default function ViewerDashboard({ onTournamentSelect }) {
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

  // Filter events by sport
  const getFilteredEvents = () => {
    if (currentFilter === 'all') return events;
    return events.filter(e => {
      const sportName = typeof e.sport === 'string' ? e.sport : e.sport_name;
      return sportName && sportName.toLowerCase() === currentFilter.toLowerCase();
    });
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
        
        {/* Filter Bar */}
        <div className="filters-bar" id="events">
          <div className="filter-group">
            <button 
              className={`filter-btn ${currentFilter === 'all' ? 'active' : ''}`}
              onClick={() => handleFilterChange('all')}
            >
              All Sports <span className="league-count">{events.length}</span>
            </button>
            {sports.map((sport) => {
              const sportCount = events.filter(e => {
                const eventSport = typeof e.sport === 'string' ? e.sport : e.sport_name;
                return eventSport && eventSport.toLowerCase() === sport.name.toLowerCase();
              }).length;
              return (
                <button 
                  key={sport.id}
                  className={`filter-btn ${currentFilter === sport.name ? 'active' : ''}`}
                  onClick={() => handleFilterChange(sport.name)}
                >
                  {capitalizeFirst(sport.name)} <span className="league-count">{sportCount}</span>
                </button>
              );
            })}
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
            </div>
          </div>

          {/* Right: Matches Grid */}
          <div className="right-panel">
            <div className="matches-grid-container" id="matchesGrid">
              {eventsOnPage.map((event) => {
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
      </div>
    </main>
  );
}
