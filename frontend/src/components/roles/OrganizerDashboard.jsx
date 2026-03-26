import React, { useState, useEffect } from 'react';
import { Plus, ClipboardList, Trophy, Users, BarChart3, User as UserIcon, ArrowLeft, Edit, Trash2, X, Calendar, MapPin, Zap, ChevronDown, ChevronRight } from 'lucide-react';
import CreateEventModal from './CreateEventModal';
import '../../styles/Dashboard.css';

export default function OrganizerDashboard({ homeClickCount }) {
  const [activeView, setActiveView] = useState('main');
  const [showCreateEventModal, setShowCreateEventModal] = useState(false);
  const [showEditEventModal, setShowEditEventModal] = useState(false);
  const [showCreateTournamentModal, setShowCreateTournamentModal] = useState(false);
  const [showEditTournamentModal, setShowEditTournamentModal] = useState(false);
  const [showCreateMatchModal, setShowCreateMatchModal] = useState(false);
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [currentEventForTournament, setCurrentEventForTournament] = useState(null);
  const [selectedTournament, setSelectedTournament] = useState(null);
  const [currentTournamentForMatch, setCurrentTournamentForMatch] = useState(null);
  const [events, setEvents] = useState([]);
  const [allEvents, setAllEvents] = useState([]);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [tournaments, setTournaments] = useState({});
  const [matches, setMatches] = useState({});
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventForm, setEventForm] = useState({
    name: '',
    sport: '',
    category: '',
    location: '',
    date: ''
  });
  const [tournamentForm, setTournamentForm] = useState({
    name: ''
  });
  const [matchForm, setMatchForm] = useState({
    team1: '',
    team2: '',
    location: '',
    date: '',
    time: ''
  });
  const [sports, setSports] = useState([]);
  const [pendingMatches, setPendingMatches] = useState([]);
  const [loadingScoreApproval, setLoadingScoreApproval] = useState(false);
  const [pendingRegistrations, setPendingRegistrations] = useState([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const [allEventRegistrations, setAllEventRegistrations] = useState([]);
  const [loadingEventRegistrations, setLoadingEventRegistrations] = useState(false);

  // Fetch sports for the form
  const fetchSports = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/sports/');
      if (response.ok) {
        const data = await response.json();
        setSports(Array.isArray(data) ? data : data.results || []);
      }
    } catch (error) {
      console.error('Error fetching sports:', error);
    }
  };

  // Get current user info
  const getCurrentUser = () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  };

  // Fetch user's events
  const fetchMyEvents = async () => {
    try {
      setLoading(true);
      const user = getCurrentUser();

      if (!user || !user.id) {
        console.error('User not found');
        return;
      }

      const response = await fetch(`http://localhost:8000/api/events/?organizer=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const allFetchedEvents = Array.isArray(data) ? data : data.results || [];
        // Filter client-side to ensure only user's events are shown
        const myEvents = allFetchedEvents.filter(event => event.organizer === user.id);
        setEvents(myEvents);
      }
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch ALL events (for "Show All Events" toggle)
  const fetchAllEvents = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:8000/api/events/', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAllEvents(Array.isArray(data) ? data : data.results || []);
      }
    } catch (error) {
      console.error('Error fetching all events:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch teams for the current event
  const fetchTeamsForEvent = async (eventId) => {
    try {
      // First get the event details to get its sport
      const eventResponse = await fetch(`http://localhost:8000/api/events/${eventId}/`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      
      if (eventResponse.ok) {
        const eventData = await eventResponse.json();
        const sportId = eventData.sport;
        
        // Fetch all teams filtered by the event's sport
        const response = await fetch(`http://localhost:8000/api/teams/?sport=${sportId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          const allTeams = Array.isArray(data) ? data : data.results || [];
          
          // Get approved team registrations for filtering
          const registrationsResponse2 = await fetch(`http://localhost:8000/api/registrations/?event=${eventId}&status=approved`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
            }
          });
          
          if (registrationsResponse2.ok) {
            const regData = registrationsResponse2.json();
            const approvedReg = await regData;
            const approvedRegistrations = Array.isArray(approvedReg) ? approvedReg : approvedReg.results || [];
            
            // Extract team names from approved registrations (where user_role is team_leader)
            const approvedTeamNames = new Set(
              approvedRegistrations
                .filter(reg => reg.user_role === 'team_leader' && reg.team_name)
                .map(reg => reg.team_name)
            );
            
            // Filter teams to only show approved ones
            const filteredTeams = allTeams.filter(team => approvedTeamNames.has(team.name));
            setTeams(filteredTeams);
          } else {
            setTeams(allTeams);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    }
  };

  // Load sports when component mounts
  useEffect(() => {
    fetchSports();
  }, []);

  // Load events when My Events view or Tournaments view is opened
  useEffect(() => {
    if (activeView === 'my-events' || activeView === 'tournaments') {
      fetchMyEvents();
    }
  }, [activeView]);

  // Load matches for all tournaments when tournaments view is opened
  useEffect(() => {
    if (activeView === 'tournaments' && currentEventForTournament && currentEventForTournament.id) {
      // First fetch tournaments for the selected event
      fetchTournamentsForEvent(currentEventForTournament.id);
      
      // Then fetch matches for all tournaments
      const eventTournaments = tournaments[currentEventForTournament.id] || [];
      eventTournaments.forEach(tournament => {
        if (!matches[tournament.id]) {
          fetchMatchesForTournament(tournament.id);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, currentEventForTournament, tournaments]);

  // Listen for home button click in navbar
  useEffect(() => {
    if (homeClickCount > 0) {
      setActiveView('main');
    }
  }, [homeClickCount]);

  // Fetch pending matches for Score Approval view
  useEffect(() => {
    if (activeView === 'score-approval') {
      const fetchPendingMatches = async () => {
        setLoadingScoreApproval(true);
        try {
          // First get organizer's events
          const user = JSON.parse(localStorage.getItem('user') || '{}');
          const eventsResponse = await fetch('http://localhost:8000/api/events/?organizer=' + user.id, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
            }
          });
          if (!eventsResponse.ok) throw new Error('Failed to fetch events');
          const eventsData = await eventsResponse.json();
          const organizerEvents = Array.isArray(eventsData) ? eventsData : eventsData.results || [];

          // For each event, get tournaments and their matches
          const allPendingMatches = [];
          for (const event of organizerEvents) {
            const tournamentsResponse = await fetch(`http://localhost:8000/api/tournaments/?event=${event.id}`, {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
              }
            });
            if (!tournamentsResponse.ok) continue;
            const tournamentsData = await tournamentsResponse.json();
            const tournaments = Array.isArray(tournamentsData) ? tournamentsData : tournamentsData.results || [];

            // Get matches for each tournament
            for (const tournament of tournaments) {
              const matchesResponse = await fetch(`http://localhost:8000/api/matches/?tournament=${tournament.id}`, {
                headers: {
                  'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                }
              });
              if (!matchesResponse.ok) continue;
              const matchesData = await matchesResponse.json();
              const matches = Array.isArray(matchesData) ? matchesData : matchesData.results || [];

              // Filter for pending matches with scores
              const pendingWithScores = matches.filter(m => 
                m.status === 'pending' && 
                m.t1_score !== null && m.t1_score !== undefined &&
                m.t2_score !== null && m.t2_score !== undefined
              );
              allPendingMatches.push(...pendingWithScores.map(m => (
                {
                  ...m,
                  tournamentName: tournament.name,
                  eventName: event.name
                }
              )));
            }
          }
          setPendingMatches(allPendingMatches);
        } catch (error) {
          console.error('Error fetching pending matches:', error);
        } finally {
          setLoadingScoreApproval(false);
        }
      };
      fetchPendingMatches();
    }
  }, [activeView]);

  // Fetch pending registrations when registration-approval view is active
  useEffect(() => {
    if (activeView === 'registration-approval') {
      const fetchPendingRegistrations = async () => {
        setLoadingRegistrations(true);
        try {
          const user = JSON.parse(localStorage.getItem('user') || '{}');
          // Get all events organized by this user
          const eventsResponse = await fetch('http://localhost:8000/api/events/?organizer=' + user.id, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
            }
          });
          if (!eventsResponse.ok) throw new Error('Failed to fetch events');
          const eventsData = await eventsResponse.json();
          const organizerEvents = Array.isArray(eventsData) ? eventsData : eventsData.results || [];
          const eventIds = organizerEvents.map(e => e.id);

          // Get all pending registrations for those events
          const allRegistrations = [];
          for (const eventId of eventIds) {
            const regsResponse = await fetch(`http://localhost:8000/api/registrations/?event=${eventId}&status=pending`, {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
              }
            });
            if (!regsResponse.ok) continue;
            const regsData = await regsResponse.json();
            const registrations = Array.isArray(regsData) ? regsData : regsData.results || [];
            
            // Add event name to each registration
            const event = organizerEvents.find(e => e.id === eventId);
            allRegistrations.push(...registrations.map(r => ({
              ...r,
              eventName: event ? event.name : 'Unknown Event'
            })));
          }
          setPendingRegistrations(allRegistrations);
        } catch (error) {
          console.error('Error fetching pending registrations:', error);
        } finally {
          setLoadingRegistrations(false);
        }
      };
      fetchPendingRegistrations();
    }
  }, [activeView]);

  // Load registrations when participants view is opened
  useEffect(() => {
    if (activeView === 'participants' && currentEventForTournament?.id) {
      fetchAllEventRegistrations(currentEventForTournament.id);
    }
  }, [activeView, currentEventForTournament]);

  // Fetch all registrations (any status) for a specific event
  const fetchAllEventRegistrations = async (eventId) => {
    setLoadingEventRegistrations(true);
    try {
      const response = await fetch(`http://localhost:8000/api/registrations/?event=${eventId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        const registrations = Array.isArray(data) ? data : data.results || [];
        setAllEventRegistrations(registrations);
      }
    } catch (error) {
      console.error('Error fetching event registrations:', error);
    } finally {
      setLoadingEventRegistrations(false);
    }
  };

  // Fetch tournaments for a specific event
  const fetchTournamentsForEvent = async (eventId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/tournaments/?event=${eventId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const tournamentsArray = Array.isArray(data) ? data : data.results || [];
        setTournaments(prev => ({
          ...prev,
          [eventId]: tournamentsArray
        }));
      } else {
        console.log('No tournaments endpoint, trying matches...');
        // Fallback to matches if tournaments endpoint doesn't exist
        const matchResponse = await fetch(`http://localhost:8000/api/matches/?event=${eventId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          }
        });
        if (matchResponse.ok) {
          const data = await matchResponse.json();
          const matchesArray = Array.isArray(data) ? data : data.results || [];
          setTournaments(prev => ({
            ...prev,
            [eventId]: matchesArray
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching tournaments:', error);
    }
  };

  const buttonStyle = {
    background: 'linear-gradient(135deg, var(--primary-color) 0%, var(--primary-color-dark, #0652dd) 100%)',
    color: 'white',
    border: 'none',
    padding: '20px 30px',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '600',
    transition: 'all 0.3s ease',
    boxShadow: '0 4px 12px rgba(7, 100, 241, 0.3)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    minHeight: '150px',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden'
  };

  const buttonHoverStyle = {
    ...buttonStyle,
    boxShadow: '0 0 0 3px rgba(7, 100, 241, 0.5), inset 0 0 20px rgba(255, 255, 255, 0.2)',
    background: 'linear-gradient(135deg, #0652dd 0%, var(--primary-color) 100%)',
    filter: 'brightness(1.1)'
  };

  const BackButton = () => (
    <button
      onClick={() => setActiveView('main')}
      style={{
        background: 'transparent',
        border: '2px solid var(--primary-color)',
        color: 'var(--primary-color)',
        padding: '8px 16px',
        borderRadius: '8px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: '600',
        marginBottom: '30px',
        transition: 'all 0.3s ease',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.background = 'var(--primary-color)';
        e.currentTarget.style.color = 'white';
        e.currentTarget.style.boxShadow = '0 0 0 2px rgba(7, 100, 241, 0.3), inset 0 0 10px rgba(255, 255, 255, 0.2)';
        e.currentTarget.style.filter = 'brightness(1.15)';
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.background = 'transparent';
        e.currentTarget.style.color = 'var(--primary-color)';
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.filter = 'brightness(1)';
      }}
    >
      <ArrowLeft size={18} />
      Back to Main
    </button>
  );

  const handleCreateEventClick = () => {
    setShowCreateEventModal(true);
  };

  const handleEventFormChange = (e) => {
    const { name, value } = e.target;
    setEventForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCreateEventSubmit = async (e) => {
    e.preventDefault();
    try {
      // Get current user from localStorage
      const userStr = localStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;

      if (!user || !user.id) {
        console.error('User not found in localStorage');
        return;
      }

      const eventPayload = {
        name: eventForm.name,
        sport: parseInt(eventForm.sport),
        category: eventForm.category,
        location: eventForm.location,
        date: eventForm.date,
        organizer: user.id
      };

      const response = await fetch('http://localhost:8000/api/events/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify(eventPayload)
      });

      if (response.ok) {
        alert('Event created successfully!');
        setShowCreateEventModal(false);
        setEventForm({
          name: '',
          sport: '',
          category: '',
          location: '',
          date: ''
        });
        setActiveView('my-events');
      } else {
        const error = await response.json();
        console.error('Error creating event:', error);
        alert('Error creating event: ' + JSON.stringify(error));
      }
    } catch (error) {
      console.error('Error creating event:', error);
      alert('Error creating event: ' + error.message);
    }
  };

  const handleCloseModal = () => {
    setShowCreateEventModal(false);
    setEventForm({
      name: '',
      sport: '',
      category: '',
      location: '',
      date: ''
    });
  };

  const handleEditEvent = (event) => {
    setSelectedEvent(event);
    setEventForm({
      name: event.name,
      sport: event.sport,
      category: event.category,
      location: event.location,
      date: event.date
    });
    setShowEditEventModal(true);
  };

  const handleUpdateEventSubmit = async (e) => {
    e.preventDefault();
    try {
      const eventPayload = {
        name: eventForm.name,
        sport: parseInt(eventForm.sport),
        category: eventForm.category,
        location: eventForm.location,
        date: eventForm.date
      };

      const response = await fetch(`http://localhost:8000/api/events/${selectedEvent.id}/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify(eventPayload)
      });

      if (response.ok) {
        alert('Event updated successfully!');
        setShowEditEventModal(false);
        fetchMyEvents();
      } else {
        const errorData = await response.json();
        alert('Error updating event: ' + JSON.stringify(errorData));
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error updating event');
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        const response = await fetch(`http://localhost:8000/api/events/${eventId}/`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          }
        });

        if (response.ok) {
          alert('Event deleted successfully!');
          fetchMyEvents();
        } else {
          alert('Error deleting event');
        }
      } catch (error) {
        console.error('Error:', error);
        alert('Error deleting event');
      }
    }
  };

  const handleViewDetails = (event) => {
    if (expandedEventId === event.id) {
      setExpandedEventId(null);
    } else {
      setExpandedEventId(event.id);
      if (!tournaments[event.id]) {
        fetchTournamentsForEvent(event.id);
      }
    }
  };

  const handleCreateTournamentClick = (event) => {
    setCurrentEventForTournament(event);
    setTournamentForm({ name: '' });
    setShowCreateTournamentModal(true);
  };

  const handleCreateTournamentSubmit = async (e) => {
    e.preventDefault();
    
    if (!tournamentForm.name.trim()) {
      alert('Tournament name is required');
      return;
    }

    if (!currentEventForTournament) {
      alert('No event selected');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/tournaments/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          name: tournamentForm.name,
          event: currentEventForTournament.id
        })
      });

      if (response.ok) {
        alert('Tournament created successfully!');
        const eventId = currentEventForTournament.id;
        setShowCreateTournamentModal(false);
        setTournamentForm({ name: '' });
        // Refresh tournaments for this event
        fetchTournamentsForEvent(eventId);
      } else {
        const data = await response.json();
        alert(`Error creating tournament: ${data.detail || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error creating tournament');
    }
  };

  const handleEditTournament = (tournament) => {
    setSelectedTournament(tournament);
    setTournamentForm({ name: tournament.name });
    setShowEditTournamentModal(true);
  };

  const handleUpdateTournamentSubmit = async (e) => {
    e.preventDefault();

    if (!tournamentForm.name.trim()) {
      alert('Tournament name is required');
      return;
    }

    if (!selectedTournament) {
      alert('No tournament selected');
      return;
    }

    try {
      const response = await fetch(`http://localhost:8000/api/tournaments/${selectedTournament.id}/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          name: tournamentForm.name
        })
      });

      if (response.ok) {
        alert('Tournament updated successfully!');
        setShowEditTournamentModal(false);
        setSelectedTournament(null);
        setTournamentForm({ name: '' });
        // Refresh tournaments
        if (currentEventForTournament && currentEventForTournament.id) {
          fetchTournamentsForEvent(currentEventForTournament.id);
        }
      } else {
        const errorData = await response.json();
        console.error('Update error:', errorData);
        alert(`Error updating tournament: ${errorData.detail || JSON.stringify(errorData)}`);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error updating tournament');
    }
  };

  const handleDeleteTournament = async (tournamentId) => {
    if (window.confirm('Are you sure you want to delete this tournament?')) {
      try {
        const response = await fetch(`http://localhost:8000/api/tournaments/${tournamentId}/`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          }
        });

        if (response.ok) {
          alert('Tournament deleted successfully!');
          if (currentEventForTournament) {
            fetchTournamentsForEvent(currentEventForTournament.id);
          }
        } else {
          alert('Error deleting tournament');
        }
      } catch (error) {
        console.error('Error:', error);
        alert('Error deleting tournament');
      }
    }
  };

  const fetchMatchesForTournament = async (tournamentId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/matches/?tournament=${tournamentId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setMatches(prev => ({
          ...prev,
          [tournamentId]: Array.isArray(data) ? data : data.results || []
        }));
      }
    } catch (error) {
      console.error('Error fetching matches:', error);
    }
  };

  const handleCreateMatchClick = (tournament) => {
    setCurrentTournamentForMatch(tournament);
    setMatchForm({
      team1: '',
      team2: '',
      location: '',
      date: '',
      time: ''
    });
    // Fetch teams for the current event
    if (currentEventForTournament?.id) {
      fetchTeamsForEvent(currentEventForTournament.id);
    }
    setShowCreateMatchModal(true);
  };

  const handleCreateMatchSubmit = async (e) => {
    e.preventDefault();

    if (!matchForm.team1 || !matchForm.team2) {
      alert('Both teams must be selected');
      return;
    }

    if (matchForm.team1 === matchForm.team2) {
      alert('Team 1 and Team 2 cannot be the same');
      return;
    }

    if (!currentTournamentForMatch) {
      alert('No tournament selected');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/matches/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          team1: matchForm.team1,
          team2: matchForm.team2,
          tournament: currentTournamentForMatch.id
        })
      });

      if (response.ok) {
        alert('Match created successfully!');
        setShowCreateMatchModal(false);
        setMatchForm({ team1: '', team2: '', date: '' });
        fetchMatchesForTournament(currentTournamentForMatch.id);
      } else {
        const data = await response.json();
        alert(`Error creating match: ${data.detail || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error creating match');
    }
  };

  const handleDeleteMatch = async (matchId) => {
    if (window.confirm('Are you sure you want to delete this match?')) {
      try {
        const response = await fetch(`http://localhost:8000/api/matches/${matchId}/`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          }
        });

        if (response.ok) {
          alert('Match deleted successfully!');
          if (currentTournamentForMatch) {
            fetchMatchesForTournament(currentTournamentForMatch.id);
          }
        } else {
          alert('Error deleting match');
        }
      } catch (error) {
        console.error('Error:', error);
        alert('Error deleting match');
      }
    }
  };

  const handleApproveScore = async (matchId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/matches/${matchId}/verify/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        alert('Score approved! Players from both teams have been notified.');
        setPendingMatches(pendingMatches.filter(m => m.id !== matchId));
      } else {
        alert('Failed to approve score');
      }
    } catch (error) {
      console.error('Error approving score:', error);
      alert('Error approving score');
    }
  };

  const handleRejectScore = async (matchId) => {
    try {
      // Call the reject_score action endpoint
      const response = await fetch(`http://localhost:8000/api/matches/${matchId}/reject_score/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        alert('Score removed and judges have been notified!');
        setPendingMatches(pendingMatches.filter(m => m.id !== matchId));
      } else {
        alert('Failed to reject score');
      }
    } catch (error) {
      console.error('Error rejecting score:', error);
      alert('Error rejecting score');
    }
  };

  const handleApproveRegistration = async (registrationId) => {
    try {
      // First get the registration details to send notifications
      const registrationResponse = await fetch(`http://localhost:8000/api/registrations/${registrationId}/`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      const registration = registrationResponse.ok ? await registrationResponse.json() : null;

      const response = await fetch(`http://localhost:8000/api/registrations/${registrationId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ status: 'approved' })
      });
      if (response.ok) {
        // Send notification to user
        if (registration) {
          try {
            await fetch(`http://localhost:8000/api/notifications/`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
              },
              body: JSON.stringify({
                user: registration.user,
                type: 'registration_status_changed',
                title: `Registration Approved`,
                message: `Your registration for ${registration.event_name} has been approved`,
                status: 'unread'
              })
            });
          } catch (notifError) {
            console.error('Error sending notification:', notifError);
          }

          // If team leader, send notifications to all team members
          if (registration.user_role === 'team_leader' && registration.team_name) {
            try {
              const playersResponse = await fetch(`http://localhost:8000/api/players/?team=${encodeURIComponent(registration.team_name)}`, {
                headers: {
                  'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                }
              });
              if (playersResponse.ok) {
                const playersData = await playersResponse.json();
                const players = Array.isArray(playersData) ? playersData : playersData.results || [];
                
                for (const player of players) {
                  try {
                    await fetch(`http://localhost:8000/api/notifications/`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                      },
                      body: JSON.stringify({
                        user: player.user,
                        type: 'team_registration_status_changed',
                        title: `Team Registration Approved`,
                        message: `Your team's registration for ${registration.event_name} has been approved`,
                        status: 'unread'
                      })
                    });
                  } catch (err) {
                    console.error('Error sending team notification:', err);
                  }
                }
              }
            } catch (teamError) {
              console.error('Error fetching team players:', teamError);
            }
          }
        }

        alert('Registration approved!');
        setPendingRegistrations(pendingRegistrations.filter(r => r.id !== registrationId));
      } else {
        alert('Failed to approve registration');
      }
    } catch (error) {
      console.error('Error approving registration:', error);
      alert('Error approving registration');
    }
  };

  const handleDenyRegistration = async (registrationId) => {
    try {
      // First get the registration details to send notifications
      const registrationResponse = await fetch(`http://localhost:8000/api/registrations/${registrationId}/`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      const registration = registrationResponse.ok ? await registrationResponse.json() : null;

      const response = await fetch(`http://localhost:8000/api/registrations/${registrationId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ status: 'rejected' })
      });
      if (response.ok) {
        // Send notification to user
        if (registration) {
          try {
            await fetch(`http://localhost:8000/api/notifications/`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
              },
              body: JSON.stringify({
                user: registration.user,
                type: 'registration_status_changed',
                title: `Registration Denied`,
                message: `Your registration for ${registration.event_name} has been denied`,
                status: 'unread'
              })
            });
          } catch (notifError) {
            console.error('Error sending notification:', notifError);
          }

          // If team leader, send notifications to all team members
          if (registration.user_role === 'team_leader' && registration.team_name) {
            try {
              const playersResponse = await fetch(`http://localhost:8000/api/players/?team=${encodeURIComponent(registration.team_name)}`, {
                headers: {
                  'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                }
              });
              if (playersResponse.ok) {
                const playersData = await playersResponse.json();
                const players = Array.isArray(playersData) ? playersData : playersData.results || [];
                
                for (const player of players) {
                  try {
                    await fetch(`http://localhost:8000/api/notifications/`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                      },
                      body: JSON.stringify({
                        user: player.user,
                        type: 'team_registration_status_changed',
                        title: `Team Registration Denied`,
                        message: `Your team's registration for ${registration.event_name} has been denied`,
                        status: 'unread'
                      })
                    });
                  } catch (err) {
                    console.error('Error sending team notification:', err);
                  }
                }
              }
            } catch (teamError) {
              console.error('Error fetching team players:', teamError);
            }
          }
        }

        alert('Registration denied!');
        setPendingRegistrations(pendingRegistrations.filter(r => r.id !== registrationId));
      } else {
        alert('Failed to deny registration');
      }
    } catch (error) {
      console.error('Error denying registration:', error);
      alert('Error denying registration');
    }
  };

  // Update registration status from participants view and send notifications
  const handleChangeRegistrationStatus = async (registration, newStatus) => {
    try {
      const response = await fetch(`http://localhost:8000/api/registrations/${registration.id}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        // Send notification to user
        try {
          await fetch(`http://localhost:8000/api/notifications/`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
            },
            body: JSON.stringify({
              user: registration.user,
              type: 'registration_status_changed',
              title: `Registration Status Changed`,
              message: `Your registration for ${registration.event_name} has been ${newStatus}`,
              status: 'unread'
            })
          });
        } catch (notifError) {
          console.error('Error sending notification:', notifError);
        }

        // If team leader, send notifications to all team members
        if (registration.user_role === 'team_leader' && registration.team_name) {
          try {
            const playersResponse = await fetch(`http://localhost:8000/api/players/?team=${encodeURIComponent(registration.team_name)}`, {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
              }
            });
            if (playersResponse.ok) {
              const playersData = await playersResponse.json();
              const players = Array.isArray(playersData) ? playersData : playersData.results || [];
              
              // Send notification to each player
              for (const player of players) {
                try {
                  await fetch(`http://localhost:8000/api/notifications/`, {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                    },
                    body: JSON.stringify({
                      user: player.user,
                      type: 'team_registration_status_changed',
                      title: `Team Registration Updated`,
                      message: `Your team's registration for ${registration.event_name} has been ${newStatus}`,
                      status: 'unread'
                    })
                  });
                } catch (err) {
                  console.error('Error sending team notification:', err);
                }
              }
            }
          } catch (teamError) {
            console.error('Error fetching team players:', teamError);
          }
        }

        // Refresh registrations list
        if (currentEventForTournament?.id) {
          fetchAllEventRegistrations(currentEventForTournament.id);
        }
        alert(`Registration status changed to ${newStatus}!`);
      } else {
        alert('Failed to update registration');
      }
    } catch (error) {
      console.error('Error updating registration:', error);
      alert('Error updating registration');
    }
  };

  // Main Dashboard View
  if (activeView === 'main') {
    return (
      <main className="dashboard-main">
        <CreateEventModal
          isOpen={showCreateEventModal}
          eventForm={eventForm}
          onFormChange={handleEventFormChange}
          onSubmit={handleCreateEventSubmit}
          onClose={handleCloseModal}
        />
        <div className="dashboard-container">
          <div style={{ padding: '60px 20px' }}>
            <h1 style={{ fontSize: '2.5rem', marginBottom: '20px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '15px' }}>
              <UserIcon size={36} /> Organizer Dashboard
            </h1>
            <p style={{ fontSize: '1.1rem', color: 'var(--primary-color)', marginBottom: '60px', textAlign: 'center' }}>
              Manage your tournaments, events, and matches
            </p>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '30px',
              maxWidth: '1200px',
              margin: '0 auto'
            }}>
              {/* Create Event Button */}
              <button
                onMouseOver={(e) => Object.assign(e.currentTarget.style, buttonHoverStyle)}
                onMouseOut={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
                onClick={handleCreateEventClick}
                style={buttonStyle}
              >
                <Plus size={32} />
                <span>Create Event</span>
              </button>

              {/* My Events Button */}
              <button
                onMouseOver={(e) => Object.assign(e.currentTarget.style, buttonHoverStyle)}
                onMouseOut={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
                onClick={() => setActiveView('my-events')}
                style={buttonStyle}
              >
                <ClipboardList size={32} />
                <span>My Events</span>
              </button>

              {/* Tournaments & Matches Button */}
              <button
                onMouseOver={(e) => Object.assign(e.currentTarget.style, buttonHoverStyle)}
                onMouseOut={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
                onClick={() => setActiveView('tournaments')}
                style={buttonStyle}
              >
                <Trophy size={32} />
                <span>Tournaments & Matches</span>
              </button>

              {/* Registrations Button */}
              <button
                onMouseOver={(e) => Object.assign(e.currentTarget.style, buttonHoverStyle)}
                onMouseOut={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
                onClick={() => setActiveView('registration-approval')}
                style={buttonStyle}
              >
                <Users size={32} />
                <span>Registrations</span>
              </button>

              {/* Score Approval Button */}
              <button
                onMouseOver={(e) => Object.assign(e.currentTarget.style, buttonHoverStyle)}
                onMouseOut={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
                onClick={() => setActiveView('score-approval')}
                style={buttonStyle}
              >
                <BarChart3 size={32} />
                <span>Score Approval</span>
              </button>

            </div>
          </div>
        </div>
      </main>
    );
  }

  // Create Event View
  if (activeView === 'create-event') {
    return (
      <main className="dashboard-main">
        <div className="dashboard-container" style={{ padding: '40px 20px' }}>
          <BackButton />
          <h2 style={{ fontSize: '2rem', marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '12px' }}><Plus size={28} /> Create Event</h2>
          <div style={{
            background: 'var(--secondary-color)',
            padding: '40px',
            borderRadius: '12px',
            border: '2px solid var(--primary-color)',
            maxWidth: '600px'
          }}>
            <p style={{ color: 'var(--text-color)', marginBottom: '20px' }}>
              Create a new tournament or event for your organization.
            </p>
            <p style={{ color: '#999', fontSize: '0.9rem' }}>
              Coming soon - Event creation form will be available here
            </p>
          </div>
        </div>
      </main>
    );
  }

  // My Events View
  if (activeView === 'my-events') {
    return (
      <main className="dashboard-main">
        <div className="dashboard-container" style={{ padding: '40px 20px' }}>
          <BackButton />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
            <h2 style={{ fontSize: '2rem', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
              <ClipboardList size={28} /> {showAllEvents ? 'All Events' : 'My Events'}
            </h2>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button
                onClick={() => {
                  setShowAllEvents(!showAllEvents);
                  if (!showAllEvents && allEvents.length === 0) {
                    fetchAllEvents();
                  }
                }}
                style={{
                  background: showAllEvents ? 'var(--primary-color)' : 'transparent',
                  color: showAllEvents ? 'white' : 'var(--primary-color)',
                  border: '2px solid var(--primary-color)',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  if (!showAllEvents) {
                    e.currentTarget.style.background = 'rgba(7, 64, 241, 0.1)';
                  }
                }}
                onMouseOut={(e) => {
                  if (!showAllEvents) {
                    e.currentTarget.style.background = 'transparent';
                  }
                }}
              >
                {showAllEvents ? 'Show My Events' : 'Show All Events'}
              </button>
              <button
                onClick={handleCreateEventClick}
              style={{
                background: 'linear-gradient(135deg, var(--primary-color) 0%, #0652dd 100%)',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.3s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.5), inset 0 0 20px rgba(255, 255, 255, 0.2)';
                e.currentTarget.style.filter = 'brightness(1.1)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.filter = 'brightness(1)';
              }}
            >
              <Plus size={18} /> Create Event
            </button>
            </div>
          </div>

          {loading ? (
            <div style={{ color: 'var(--text-color)', textAlign: 'center', padding: '40px' }}>
              Loading your events...
            </div>
          ) : (showAllEvents ? allEvents : events).length === 0 ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center'
            }}>
              <p style={{ color: 'var(--text-color)', marginBottom: '20px' }}>
                You haven't created any events yet.
              </p>
              <button
                onClick={handleCreateEventClick}
                style={{
                  background: 'var(--primary-color)',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: '600'
                }}
              >
                Create Your First Event
              </button>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '20px'
            }}>
              {(showAllEvents ? allEvents : events).map(event => {
                const currentUser = getCurrentUser();
                const isOwner = currentUser && event.organizer === currentUser.id;
                return (
                <div
                  key={event.id}
                  style={{
                    background: 'var(--secondary-color)',
                    border: '2px solid var(--primary-color)',
                    borderRadius: '12px',
                    padding: '20px',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '280px'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.3), inset 0 0 20px rgba(255, 255, 255, 0.1)';
                    if (expandedEventId !== event.id) {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                    }
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.boxShadow = 'none';
                    if (expandedEventId !== event.id) {
                      e.currentTarget.style.transform = 'translateY(0)';
                    }
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 12px 0', color: 'var(--text-color)', fontSize: '1.4rem' }}>
                      {event.name}
                    </h3>
                    <div style={{ color: '#999', fontSize: '1rem', marginBottom: '12px' }}>
                    <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={16} /> {event.date}
                    </p>
                    <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={16} /> {event.location}
                    </p>
                    <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Trophy size={16} /> {event.sport_name || event.sport}
                    </p>
                    <p style={{ margin: '4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Zap size={16} /> {event.category}
                    </p>
                    {showAllEvents && (
                      <p style={{ margin: '8px 0 0 0', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                        <UserIcon size={16} /> Organized by: {event.organizer_name || 'Unknown'}
                      </p>
                    )}
                  </div>
                    </div>
                  <div style={{
                    display: 'flex',
                    gap: '8px',
                    marginTop: '16px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                    paddingTop: '16px'
                  }}>
                    <button
                      onClick={() => {
                        setCurrentEventForTournament(event);
                        setActiveView('tournaments');
                      }}
                      style={{
                        flex: 1,
                        background: 'transparent',
                        border: 'none',
                        color: '#000',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.color = 'var(--primary-color)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.color = '#000';
                      }}
                      title="View Tournaments"
                    >
                      <Trophy size={18} />
                    </button>
                    <button
                      onClick={() => {
                        setCurrentEventForTournament(event);
                        setActiveView('participants');
                      }}
                      style={{
                        flex: 1,
                        background: 'transparent',
                        border: 'none',
                        color: '#000',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.color = '#17a2b8';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.color = '#000';
                      }}
                      title="Manage Participants"
                    >
                      <Users size={18} />
                    </button>
                    {isOwner && (
                      <>
                    <button
                      onClick={() => handleEditEvent(event)}
                      style={{
                        flex: 1,
                        background: 'transparent',
                        border: 'none',
                        color: '#000',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.color = '#ffc107';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.color = '#000';
                      }}
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => handleDeleteEvent(event.id)}
                      style={{
                        flex: 1,
                        background: 'transparent',
                        border: 'none',
                        color: '#000',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.color = '#f44336';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.color = '#000';
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                      </>
                    )}
                  </div>

                  {/* Expandable Details Section - Overlay */}
                  {expandedEventId === event.id && (
                    <div style={{
                      position: 'absolute',
                      top: '20px',
                      left: '20px',
                      right: '20px',
                      bottom: '20px',
                      background: 'var(--secondary-color)',
                      borderRadius: '8px',
                      border: '1px solid rgba(7, 100, 241, 0.3)',
                      padding: '16px',
                      overflowY: 'auto',
                      zIndex: 10,
                      animation: 'slideDown 0.3s ease',
                      backdropFilter: 'blur(2px)',
                      boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.2)'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '16px'
                      }}>
                        <h3 style={{ margin: 0, color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem' }}>
                          <Trophy size={24} /> Tournaments ({tournaments[event.id]?.length || 0})
                        </h3>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleCreateTournamentClick(event)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#000',
                              cursor: 'pointer',
                              padding: '0',
                              borderRadius: '6px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.color = 'var(--primary-color)';
                              e.currentTarget.style.transform = 'scale(1.2)';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.color = '#000';
                              e.currentTarget.style.transform = 'scale(1)';
                            }}
                            title="Create Tournament"
                          >
                            <Plus size={18} />
                          </button>
                          <button
                            onClick={() => handleViewDetails(event)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--text-color)',
                              cursor: 'pointer',
                              fontSize: '1.2rem',
                              padding: '0',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.color = 'var(--primary-color)';
                              e.currentTarget.style.transform = 'scale(1.2)';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.color = 'var(--text-color)';
                              e.currentTarget.style.transform = 'scale(1)';
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                      
                      {tournaments[event.id]?.length === 0 ? (
                        <p style={{ color: '#999', fontSize: '1rem', margin: 0 }}>
                          No tournaments created for this event yet.
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {tournaments[event.id]?.map(tournament => (
                            <div
                              key={tournament.id}
                              style={{
                                background: 'rgba(7, 100, 241, 0.05)',
                                border: '1px solid rgba(7, 100, 241, 0.2)',
                                borderRadius: '6px',
                                padding: '16px',
                                fontSize: '0.95rem',
                                transition: 'all 0.2s ease'
                              }}
                              onMouseOver={(e) => {
                                e.currentTarget.style.background = 'rgba(7, 100, 241, 0.1)';
                                e.currentTarget.style.borderColor = 'rgba(7, 100, 241, 0.4)';
                              }}
                              onMouseOut={(e) => {
                                e.currentTarget.style.background = 'rgba(7, 100, 241, 0.05)';
                                e.currentTarget.style.borderColor = 'rgba(7, 100, 241, 0.2)';
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                <p style={{ margin: '0 0 8px 0', fontWeight: '600', color: 'var(--text-color)', fontSize: '1.1rem', flex: 1 }}>
                                  {tournament.name || tournament.title || `Tournament ${tournament.id}`}
                                </p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  <button
                                    onClick={() => {
                                      setCurrentEventForTournament(null);
                                      setSelectedTournament(tournament);
                                      setActiveView('tournaments');
                                    }}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      color: '#000',
                                      cursor: 'pointer',
                                      padding: '0',
                                      transition: 'all 0.2s ease',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}
                                    onMouseOver={(e) => {
                                      e.currentTarget.style.color = 'var(--primary-color)';
                                    }}
                                    onMouseOut={(e) => {
                                      e.currentTarget.style.color = '#000';
                                    }}
                                    title="View Details"
                                  >
                                    <ChevronRight size={16} />
                                  </button>
                                  <button
                                    onClick={() => handleEditTournament(tournament)}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      color: '#000',
                                      cursor: 'pointer',
                                      padding: '0',
                                      transition: 'all 0.2s ease',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}
                                    onMouseOver={(e) => {
                                      e.currentTarget.style.color = '#ffc107';
                                    }}
                                    onMouseOut={(e) => {
                                      e.currentTarget.style.color = '#000';
                                    }}
                                    title="Edit Tournament"
                                  >
                                    <Edit size={16} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTournament(tournament.id)}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      color: '#000',
                                      cursor: 'pointer',
                                      padding: '0',
                                      transition: 'all 0.2s ease',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}
                                    onMouseOver={(e) => {
                                      e.currentTarget.style.color = '#f44336';
                                    }}
                                    onMouseOut={(e) => {
                                      e.currentTarget.style.color = '#000';
                                    }}
                                    title="Delete Tournament"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </div>
                              {tournament.description && (
                                <p style={{ margin: '0 0 6px 0', color: '#999', fontSize: '0.95rem' }}>
                                  {tournament.description}
                                </p>
                              )}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '10px', color: '#aaa', fontSize: '0.95rem' }}>
                                {tournament.status && (
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Zap size={14} /> Status: <strong>{tournament.status}</strong>
                                  </span>
                                )}
                                {tournament.round && (
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Trophy size={14} /> Round: <strong>{tournament.round}</strong>
                                  </span>
                                )}
                                {tournament.bracket_type && (
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Users size={14} /> Type: <strong>{tournament.bracket_type}</strong>
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
              })}
            </div>
          )}

          {/* Create Event Modal */}
          <CreateEventModal
            isOpen={showCreateEventModal}
            eventForm={eventForm}
            onFormChange={handleEventFormChange}
            onSubmit={handleCreateEventSubmit}
            onClose={handleCloseModal}
          />

          {/* Edit Event Modal */}
          {showEditEventModal && selectedEvent && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              backdropFilter: 'blur(4px)'
            }}>
              <div style={{
                background: 'var(--secondary-color)',
                borderRadius: '16px',
                padding: '40px',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
                border: '2px solid var(--primary-color)',
                animation: 'slideUp 0.3s ease',
                maxHeight: '90vh',
                overflowY: 'auto'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                  <h2 style={{ fontSize: '1.8rem', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Edit size={28} /> Edit Event
                  </h2>
                  <button
                    onClick={() => setShowEditEventModal(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: 'var(--text-color)',
                      padding: '0',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.color = 'var(--primary-color)';
                      e.currentTarget.style.transform = 'scale(1.2)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.color = 'var(--text-color)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleUpdateEventSubmit}>
                  {/* Event Name */}
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      Event Name
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={eventForm.name}
                      onChange={handleEventFormChange}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  {/* Sport Dropdown */}
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      Sport
                    </label>
                    <select
                      name="sport"
                      value={eventForm.sport}
                      onChange={handleEventFormChange}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                        cursor: 'pointer'
                      }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      <option value="">Select a sport...</option>
                      {sports.map(sport => (
                        <option key={sport.id} value={sport.id}>{sport.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Category Input */}
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      Category
                    </label>
                    <input
                      type="text"
                      name="category"
                      value={eventForm.category}
                      onChange={handleEventFormChange}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  {/* Location */}
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      Location
                    </label>
                    <input
                      type="text"
                      name="location"
                      value={eventForm.location}
                      onChange={handleEventFormChange}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  {/* Date */}
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      Date
                    </label>
                    <input
                      type="date"
                      name="date"
                      value={eventForm.date}
                      onChange={handleEventFormChange}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
                    <button
                      type="button"
                      onClick={() => setShowEditEventModal(false)}
                      style={{
                        flex: 1,
                        background: 'transparent',
                        border: '2px solid var(--primary-color)',
                        color: 'var(--primary-color)',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = 'var(--primary-color)';
                        e.currentTarget.style.color = 'white';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--primary-color)';
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, var(--primary-color) 0%, #0652dd 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.5)';
                        e.currentTarget.style.filter = 'brightness(1.1)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.filter = 'brightness(1)';
                      }}
                    >
                      Update Event
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Create Tournament Modal */}
          {showCreateTournamentModal && currentEventForTournament && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              backdropFilter: 'blur(4px)'
            }}>
              <div style={{
                background: 'var(--secondary-color)',
                borderRadius: '16px',
                padding: '40px',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
                border: '2px solid var(--primary-color)',
                animation: 'slideUp 0.3s ease'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, color: 'var(--text-color)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Trophy size={24} /> Create Tournament
                  </h3>
                  <button
                    onClick={() => setShowCreateTournamentModal(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-color)',
                      cursor: 'pointer',
                      fontSize: '1.5rem',
                      padding: '0',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.color = 'var(--primary-color)';
                      e.currentTarget.style.transform = 'scale(1.2)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.color = 'var(--text-color)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    ×
                  </button>
                </div>

                <p style={{ color: '#aaa', marginBottom: '20px', fontSize: '0.95rem' }}>
                  Event: <strong>{currentEventForTournament.name}</strong>
                </p>

                <form onSubmit={handleCreateTournamentSubmit}>
                  {/* Tournament Name */}
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      Tournament Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={tournamentForm.name}
                      onChange={(e) => setTournamentForm({ ...tournamentForm, name: e.target.value })}
                      required
                      placeholder="Enter tournament name"
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = 'none';
                      }}
                      autoFocus
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
                    <button
                      type="button"
                      onClick={() => setShowCreateTournamentModal(false)}
                      style={{
                        flex: 1,
                        background: 'transparent',
                        border: '2px solid var(--primary-color)',
                        color: 'var(--primary-color)',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = 'var(--primary-color)';
                        e.currentTarget.style.color = 'white';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--primary-color)';
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, var(--primary-color) 0%, #0652dd 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.5)';
                        e.currentTarget.style.filter = 'brightness(1.1)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.filter = 'brightness(1)';
                      }}
                    >
                      Create Tournament
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Edit Tournament Modal */}
          {showEditTournamentModal && selectedTournament && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              backdropFilter: 'blur(4px)'
            }}>
              <div style={{
                background: 'var(--secondary-color)',
                borderRadius: '16px',
                padding: '40px',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
                border: '2px solid var(--primary-color)',
                animation: 'slideUp 0.3s ease'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, color: 'var(--text-color)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Edit size={24} /> Edit Tournament
                  </h3>
                  <button
                    onClick={() => setShowEditTournamentModal(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-color)',
                      cursor: 'pointer',
                      fontSize: '1.5rem',
                      padding: '0',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.color = 'var(--primary-color)';
                      e.currentTarget.style.transform = 'scale(1.2)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.color = 'var(--text-color)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleUpdateTournamentSubmit}>
                  {/* Tournament Name */}
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      Tournament Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={tournamentForm.name}
                      onChange={(e) => setTournamentForm({ ...tournamentForm, name: e.target.value })}
                      required
                      placeholder="Enter tournament name"
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = 'none';
                      }}
                      autoFocus
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
                    <button
                      type="button"
                      onClick={() => setShowEditTournamentModal(false)}
                      style={{
                        flex: 1,
                        background: 'transparent',
                        border: '2px solid var(--primary-color)',
                        color: 'var(--primary-color)',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = 'var(--primary-color)';
                        e.currentTarget.style.color = 'white';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--primary-color)';
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, var(--primary-color) 0%, #0652dd 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.5)';
                        e.currentTarget.style.filter = 'brightness(1.1)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.filter = 'brightness(1)';
                      }}
                    >
                      Update Tournament
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Create Match Modal */}
          {showCreateMatchModal && currentTournamentForMatch && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              backdropFilter: 'blur(4px)'
            }}>
              <div style={{
                background: 'var(--secondary-color)',
                borderRadius: '16px',
                padding: '40px',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
                border: '2px solid var(--primary-color)',
                animation: 'slideUp 0.3s ease'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, color: 'var(--text-color)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Plus size={24} /> Create Match
                  </h3>
                  <button
                    onClick={() => setShowCreateMatchModal(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-color)',
                      cursor: 'pointer',
                      fontSize: '1.5rem',
                      padding: '0',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.color = 'var(--primary-color)';
                      e.currentTarget.style.transform = 'scale(1.2)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.color = 'var(--text-color)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleCreateMatchSubmit}>
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      {currentEventForTournament?.is_team_sport ? 'Team 1 *' : 'Participant 1 *'}
                    </label>
                    <select
                      value={matchForm.team1}
                      onChange={(e) => setMatchForm({ ...matchForm, team1: e.target.value })}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onFocus={(e) => e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)'}
                      onBlur={(e) => e.target.style.boxShadow = 'none'}
                    >
                      <option value="">{currentEventForTournament?.is_team_sport ? 'Select Team 1' : 'Select Participant 1'}</option>
                      {teams.map(team => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: 'var(--text-color)' }}>
                      {currentEventForTournament?.is_team_sport ? 'Team 2 *' : 'Participant 2 *'}
                    </label>
                    <select
                      value={matchForm.team2}
                      onChange={(e) => setMatchForm({ ...matchForm, team2: e.target.value })}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: '2px solid var(--primary-color)',
                        background: 'var(--secondary-color)',
                        color: 'var(--text-color)',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onFocus={(e) => e.target.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.2)'}
                      onBlur={(e) => e.target.style.boxShadow = 'none'}
                    >
                      <option value="">{currentEventForTournament?.is_team_sport ? 'Select Team 2' : 'Select Participant 2'}</option>
                      {teams.map(team => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
                    <button
                      type="button"
                      onClick={() => setShowCreateMatchModal(false)}
                      style={{
                        flex: 1,
                        background: 'transparent',
                        border: '2px solid var(--primary-color)',
                        color: 'var(--primary-color)',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = 'var(--primary-color)';
                        e.currentTarget.style.color = 'white';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--primary-color)';
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, var(--primary-color) 0%, #0652dd 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.5)';
                        e.currentTarget.style.filter = 'brightness(1.1)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.filter = 'brightness(1)';
                      }}
                    >
                      Create Match
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      </main>
    );
  }

  // Tournaments & Matches View
  if (activeView === 'tournaments') {
    // Get tournaments for the selected event only
    const allTournaments = currentEventForTournament ? (tournaments[currentEventForTournament.id] || []) : [];

    return (
      <>
        <main className="dashboard-main">
          <div className="dashboard-container" style={{ padding: '40px 20px' }}>
          <button
            onClick={() => {
              setActiveView('my-events');
              setSelectedTournament(null);
              setCurrentTournamentForMatch(null);
              setShowCreateMatchModal(false);
              setMatchForm({ team1: '', team2: '', date: '' });
              setShowEditTournamentModal(false);
              setShowCreateTournamentModal(false);
              setCurrentEventForTournament(null);
              setTournamentForm({ name: '' });
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'transparent',
              border: 'none',
              color: 'var(--primary-color)',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '600',
              marginBottom: '20px',
              transition: 'all 0.2s ease',
              padding: '0'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateX(-4px)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            <ArrowLeft size={20} /> Back to Events
          </button>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <h2 style={{ fontSize: '2rem', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Trophy size={28} /> Tournaments & Matches
              </h2>
              <select
                value={currentEventForTournament?.id || ''}
                onChange={(e) => {
                  const eventId = e.target.value;
                  if (eventId) {
                    const selectedEvent = events.find(ev => ev.id === parseInt(eventId));
                    setCurrentEventForTournament(selectedEvent);
                  }
                }}
                style={{
                  padding: '10px 15px',
                  borderRadius: '6px',
                  border: '2px solid var(--primary-color)',
                  background: 'var(--secondary-color)',
                  color: 'var(--text-color)',
                  fontSize: '1rem',
                  cursor: 'pointer',
                  minWidth: '250px'
                }}
              >
                <option value="">Select an event...</option>
                {events.map(event => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </select>
            </div>
            {currentEventForTournament && (
              <button
                onClick={() => handleCreateTournamentClick(currentEventForTournament)}
                style={{
                  background: 'linear-gradient(135deg, var(--primary-color) 0%, #0652dd 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(7, 100, 241, 0.5), inset 0 0 20px rgba(255, 255, 255, 0.2)';
                  e.currentTarget.style.filter = 'brightness(1.1)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.filter = 'brightness(1)';
                }}
              >
                <Plus size={18} /> Create Tournament
              </button>
            )}
          </div>

          {!currentEventForTournament ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center'
            }}>
              <p style={{ color: '#999', fontSize: '1.1rem', marginBottom: '20px' }}>
                Please select an event first to view and manage tournaments & matches.
              </p>
              <button
                onClick={() => {
                  setActiveView('my-events');
                  setSelectedTournament(null);
                  setCurrentTournamentForMatch(null);
                  setShowCreateMatchModal(false);
                  setMatchForm({ team1: '', team2: '', date: '' });
                  setShowEditTournamentModal(false);
                  setShowCreateTournamentModal(false);
                  setCurrentEventForTournament(null);
                  setTournamentForm({ name: '' });
                }}
                style={{
                  background: 'var(--primary-color)',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: '600',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.filter = 'brightness(1.1)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.filter = 'brightness(1)';
                }}
              >
                Go to My Events
              </button>
            </div>
          ) : allTournaments.length === 0 ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center'
            }}>
              <p style={{ color: '#999', fontSize: '1.1rem' }}>
                No tournaments found. Create tournaments in your events first.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {allTournaments.map(tournament => (
                <div
                  key={tournament.id}
                  style={{
                    background: 'var(--secondary-color)',
                    padding: '25px',
                    borderRadius: '12px',
                    border: '2px solid var(--primary-color)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h3 style={{ margin: '0', fontSize: '1.5rem', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Trophy size={24} /> {tournament.name || tournament.title || `Tournament ${tournament.id}`}
                    </h3>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        onClick={() => handleEditTournament(tournament)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#000',
                          cursor: 'pointer',
                          padding: '0',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.color = '#ffc107';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.color = '#000';
                        }}
                        title="Edit Tournament"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDeleteTournament(tournament.id)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#000',
                          cursor: 'pointer',
                          padding: '0',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.color = '#f44336';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.color = '#000';
                        }}
                        title="Delete Tournament"
                      >
                        <Trash2 size={18} />
                      </button>
                      <button
                        onClick={() => handleCreateMatchClick(tournament)}
                        style={{
                          background: 'var(--primary-color)',
                          color: 'white',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.2s ease',
                          fontSize: '0.9rem',
                          fontWeight: '600'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = 'var(--primary-color)';
                          e.currentTarget.style.filter = 'brightness(1.1)';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = 'var(--primary-color)';
                          e.currentTarget.style.filter = 'brightness(1)';
                        }}
                        title="Create Match"
                      >
                        <Plus size={16} /> Match
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginBottom: '20px' }}>
                    {tournament.description && (
                      <div style={{
                        background: 'rgba(7, 100, 241, 0.05)',
                        padding: '12px',
                        borderRadius: '6px',
                        border: '1px solid rgba(7, 100, 241, 0.2)'
                      }}>
                        <p style={{ margin: '0 0 6px 0', fontWeight: '600', color: 'var(--primary-color)', fontSize: '0.85rem' }}>Description</p>
                        <p style={{ margin: '0', color: 'var(--text-color)', fontSize: '0.9rem' }}>{tournament.description}</p>
                      </div>
                    )}
                    {tournament.status && (
                      <div style={{
                        background: 'rgba(7, 100, 241, 0.05)',
                        padding: '12px',
                        borderRadius: '6px',
                        border: '1px solid rgba(7, 100, 241, 0.2)'
                      }}>
                        <p style={{ margin: '0 0 6px 0', fontWeight: '600', color: 'var(--primary-color)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}><Zap size={14} /> Status</p>
                        <p style={{ margin: '0', color: 'var(--text-color)', fontSize: '0.9rem' }}>{tournament.status}</p>
                      </div>
                    )}
                    {tournament.round && (
                      <div style={{
                        background: 'rgba(7, 100, 241, 0.05)',
                        padding: '12px',
                        borderRadius: '6px',
                        border: '1px solid rgba(7, 100, 241, 0.2)'
                      }}>
                        <p style={{ margin: '0 0 6px 0', fontWeight: '600', color: 'var(--primary-color)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}><Trophy size={14} /> Round</p>
                        <p style={{ margin: '0', color: 'var(--text-color)', fontSize: '0.9rem' }}>{tournament.round}</p>
                      </div>
                    )}
                    {tournament.bracket_type && (
                      <div style={{
                        background: 'rgba(7, 100, 241, 0.05)',
                        padding: '12px',
                        borderRadius: '6px',
                        border: '1px solid rgba(7, 100, 241, 0.2)'
                      }}>
                        <p style={{ margin: '0 0 6px 0', fontWeight: '600', color: 'var(--primary-color)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={14} /> Type</p>
                        <p style={{ margin: '0', color: 'var(--text-color)', fontSize: '0.9rem' }}>{tournament.bracket_type}</p>
                      </div>
                    )}
                  </div>

                  <h4 style={{ fontSize: '1rem', marginBottom: '12px', marginTop: '15px', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Zap size={18} /> Matches ({matches[tournament.id]?.length || 0})
                  </h4>

                  {matches[tournament.id] && matches[tournament.id].length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {matches[tournament.id].map(match => (
                        <div
                          key={match.id}
                          style={{
                            background: 'rgba(7, 100, 241, 0.05)',
                            border: '1px solid rgba(7, 100, 241, 0.2)',
                            borderRadius: '6px',
                            padding: '12px',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.background = 'rgba(7, 100, 241, 0.1)';
                            e.currentTarget.style.borderColor = 'rgba(7, 100, 241, 0.4)';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.background = 'rgba(7, 100, 241, 0.05)';
                            e.currentTarget.style.borderColor = 'rgba(7, 100, 241, 0.2)';
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ flex: 1 }}>
                              <p style={{ margin: '0 0 8px 0', color: 'var(--text-color)', fontWeight: '600', fontSize: '0.95rem' }}>
                                {currentEventForTournament?.is_team_sport ? (
                                  <>
                                    {match.team1_name || 'Team 1'} vs {match.team2_name || 'Team 2'}
                                  </>
                                ) : (
                                  <>
                                    {match.team1_name || 'Participant 1'} vs {match.team2_name || 'Participant 2'}
                                  </>
                                )}
                              </p>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', color: '#999', fontSize: '0.85rem', marginBottom: '6px' }}>
                                {(match.t1_score !== null || match.t2_score !== null) && (
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-color)', fontWeight: '600' }}>
                                    <Zap size={14} /> {match.t1_score || 0} : {match.t2_score || 0}
                                  </span>
                                )}
                                {match.status && (
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', textTransform: 'capitalize' }}>
                                    <Trophy size={14} /> {match.status === 'pending' ? 'Pending' : match.status === 'approved' ? 'Approved' : match.status}
                                  </span>
                                )}
                              </div>
                              <div style={{ display: 'flex', gap: '12px', color: '#999', fontSize: '0.85rem' }}>
                                {match.date && <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={14} /> {match.date}</span>}
                                {match.time && <span>{match.time}</span>}
                                {match.location && <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={14} /> {match.location}</span>}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '6px', marginLeft: '12px' }}>
                              <button
                                onClick={() => handleDeleteMatch(match.id)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#000',
                                  cursor: 'pointer',
                                  padding: '0',
                                  transition: 'all 0.2s ease',
                                  display: 'flex',
                                  alignItems: 'center'
                                }}
                                onMouseOver={(e) => {
                                  e.currentTarget.style.color = '#f44336';
                                }}
                                onMouseOut={(e) => {
                                  e.currentTarget.style.color = '#000';
                                }}
                                title="Delete Match"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: '0', color: '#999', fontSize: '0.9rem', textAlign: 'center', padding: '15px' }}>
                      No matches created yet
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        </main>

        {/* Tournament Creation Modal - Tournaments View */}
        {showCreateTournamentModal && currentEventForTournament && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(4px)'
          }}>
          <div style={{
            background: 'var(--secondary-color)',
            borderRadius: '16px',
            padding: '40px',
            maxWidth: '500px',
            width: '90%',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            border: '2px solid var(--primary-color)',
            animation: 'slideUp 0.3s ease'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, color: 'var(--text-color)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Trophy size={24} /> Create Tournament
              </h3>
              <button
                onClick={() => setShowCreateTournamentModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-color)',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  padding: '0',
                  lineHeight: '1'
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateTournamentSubmit}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-color)', fontWeight: '600' }}>Tournament Name</label>
                <input
                  type="text"
                  value={tournamentForm.name}
                  onChange={(e) => setTournamentForm({ ...tournamentForm, name: e.target.value })}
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
                  placeholder="Enter tournament name"
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'var(--primary-color)',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.filter = 'brightness(1.1)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.filter = 'brightness(1)';
                  }}
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateTournamentModal(false)}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '8px',
                    border: '2px solid var(--primary-color)',
                    background: 'transparent',
                    color: 'var(--primary-color)',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = 'rgba(7, 100, 241, 0.1)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tournament Edit Modal - Tournaments View */}
      {showEditTournamentModal && selectedTournament && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: 'var(--secondary-color)',
            borderRadius: '16px',
            padding: '40px',
            maxWidth: '500px',
            width: '90%',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            border: '2px solid var(--primary-color)',
            animation: 'slideUp 0.3s ease'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, color: 'var(--text-color)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Trophy size={24} /> Edit Tournament
              </h3>
              <button
                onClick={() => setShowEditTournamentModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-color)',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  padding: '0',
                  lineHeight: '1'
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUpdateTournamentSubmit}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-color)', fontWeight: '600' }}>Tournament Name</label>
                <input
                  type="text"
                  value={tournamentForm.name}
                  onChange={(e) => setTournamentForm({ ...tournamentForm, name: e.target.value })}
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
                  placeholder="Enter tournament name"
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'var(--primary-color)',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.filter = 'brightness(1.1)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.filter = 'brightness(1)';
                  }}
                >
                  Update
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditTournamentModal(false)}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '8px',
                    border: '2px solid var(--primary-color)',
                    background: 'transparent',
                    color: 'var(--primary-color)',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = 'rgba(7, 100, 241, 0.1)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

              {/* Match Creation Modal - Tournaments View */}
              {showCreateMatchModal && currentTournamentForMatch && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: 'var(--secondary-color)',
            borderRadius: '16px',
            padding: '40px',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            border: '2px solid var(--primary-color)',
            animation: 'slideUp 0.3s ease'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, color: 'var(--text-color)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Zap size={24} /> Create Match
              </h3>
              <button
                onClick={() => setShowCreateMatchModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-color)',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  padding: '0',
                  lineHeight: '1'
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateMatchSubmit}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-color)', fontWeight: '600' }}>Team 1</label>
                <select
                  value={matchForm.team1}
                  onChange={(e) => setMatchForm({ ...matchForm, team1: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '2px solid var(--primary-color)',
                    background: 'var(--secondary-color)',
                    color: 'var(--text-color)',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Select Team 1</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-color)', fontWeight: '600' }}>Team 2</label>
                <select
                  value={matchForm.team2}
                  onChange={(e) => setMatchForm({ ...matchForm, team2: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '2px solid var(--primary-color)',
                    background: 'var(--secondary-color)',
                    color: 'var(--text-color)',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Select Team 2</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'var(--primary-color)',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.filter = 'brightness(1.1)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.filter = 'brightness(1)';
                  }}
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateMatchModal(false)}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '8px',
                    border: '2px solid var(--primary-color)',
                    background: 'transparent',
                    color: 'var(--primary-color)',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = 'rgba(7, 100, 241, 0.1)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      </>
    );
  }

  if (activeView === 'match-management') {
    return (
      <main className="dashboard-main">
        <div className="dashboard-container" style={{ padding: '40px 20px' }}>
          <BackButton />
          <h2 style={{ fontSize: '2rem', marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '12px' }}><Trophy size={28} /> Match Management</h2>
          <div style={{
            background: 'var(--secondary-color)',
            padding: '40px',
            borderRadius: '12px',
            border: '2px solid var(--primary-color)',
            maxWidth: '800px'
          }}>
            <p style={{ color: 'var(--text-color)', marginBottom: '20px' }}>
              Create match brackets, schedules, and manage match details.
            </p>
            <p style={{ color: '#999', fontSize: '0.9rem' }}>
              Coming soon - Match management interface will be available here
            </p>
          </div>
        </div>
      </main>
    );
  }

  // Score Approval View
  if (activeView === 'score-approval') {
    return (
      <main className="dashboard-main">
        <div className="dashboard-container" style={{ padding: '40px 20px' }}>
          <BackButton />
          <h2 style={{ fontSize: '2rem', marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '12px' }}><BarChart3 size={28} /> Score Approval</h2>
          
          {loadingScoreApproval ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center',
              color: 'var(--text-color)'
            }}>
              Loading pending scores...
            </div>
          ) : pendingMatches.length === 0 ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center',
              color: 'var(--text-color)'
            }}>
              <p style={{ marginBottom: '10px' }}>No pending scores to approve</p>
              <p style={{ color: '#999', fontSize: '0.9rem' }}>
                Matches with submitted scores from judges will appear here
              </p>
            </div>
          ) : (
            <div style={{
              background: 'var(--secondary-color)',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              overflow: 'hidden'
            }}>
              {/* Table Header */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1.2fr 1.5fr 120px auto 120px 1fr',
                gap: '24px',
                padding: '20px',
                background: 'rgba(7, 100, 241, 0.15)',
                borderBottom: '2px solid var(--primary-color)',
                fontWeight: '700',
                color: 'var(--text-color)',
                fontSize: '0.95rem',
                alignItems: 'center'
              }}>
                <div>Event</div>
                <div>Tournament</div>
                <div style={{ textAlign: 'center' }}>Team 1</div>
                <div style={{ textAlign: 'center' }}>vs</div>
                <div style={{ textAlign: 'center' }}>Team 2</div>
                <div style={{ textAlign: 'right' }}>Actions</div>
              </div>

              {/* Table Rows */}
              {pendingMatches.map((match, index) => (
                <div key={match.id} style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1.5fr 120px auto 120px 1fr',
                  gap: '24px',
                  padding: '20px',
                  borderBottom: index < pendingMatches.length - 1 ? '1px solid rgba(7, 100, 241, 0.3)' : 'none',
                  alignItems: 'center'
                }}>
                  {/* Event */}
                  <div style={{ color: 'var(--text-color)', fontSize: '0.95rem' }}>
                    {match.eventName}
                  </div>

                  {/* Tournament */}
                  <div style={{ color: 'var(--text-color)', fontSize: '0.95rem' }}>
                    {match.tournamentName}
                  </div>

                  {/* Team 1 Score - Fixed Width Box */}
                  <div style={{
                    width: '120px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '8px 12px',
                    background: 'rgba(7, 100, 241, 0.1)',
                    borderRadius: '8px',
                    border: '1px solid var(--primary-color)'
                  }}>
                    <p style={{ margin: '0 0 4px 0', color: '#999', fontSize: '0.7rem', fontWeight: '600', textAlign: 'center', wordBreak: 'break-word' }}>
                      {match.team1_name}
                    </p>
                    <p style={{ margin: '0', color: 'var(--text-color)', fontSize: '1.8rem', fontWeight: '700', lineHeight: '1' }}>
                      {match.t1_score}
                    </p>
                  </div>

                  {/* VS */}
                  <div style={{
                    color: '#999',
                    fontWeight: '600',
                    fontSize: '0.9rem',
                    textAlign: 'center'
                  }}>
                    vs
                  </div>

                  {/* Team 2 Score - Fixed Width Box */}
                  <div style={{
                    width: '120px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '8px 12px',
                    background: 'rgba(7, 100, 241, 0.1)',
                    borderRadius: '8px',
                    border: '1px solid var(--primary-color)'
                  }}>
                    <p style={{ margin: '0 0 4px 0', color: '#999', fontSize: '0.7rem', fontWeight: '600', textAlign: 'center', wordBreak: 'break-word' }}>
                      {match.team2_name}
                    </p>
                    <p style={{ margin: '0', color: 'var(--text-color)', fontSize: '1.8rem', fontWeight: '700', lineHeight: '1' }}>
                      {match.t2_score}
                    </p>
                  </div>

                  {/* Buttons Container - Right Aligned, Close Together */}
                  <div style={{
                    display: 'flex',
                    gap: '8px',
                    justifyContent: 'flex-end'
                  }}>

                    {/* Approve Button - Square */}
                    <button
                      onClick={() => handleApproveScore(match.id)}
                      style={{
                        width: '40px',
                        height: '40px',
                        padding: '0',
                        borderRadius: '6px',
                        border: 'none',
                        background: '#28a745',
                        color: 'white',
                        cursor: 'pointer',
                        fontSize: '1.2rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = '#218838';
                        e.currentTarget.style.transform = 'scale(1.1)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = '#28a745';
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      ✓
                    </button>

                    {/* Send Back Button - Square */}
                    <button
                      onClick={() => handleRejectScore(match.id)}
                      style={{
                        width: '40px',
                        height: '40px',
                        padding: '0',
                        borderRadius: '6px',
                        border: 'none',
                        background: '#dc3545',
                        color: 'white',
                        cursor: 'pointer',
                        fontSize: '1.2rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = '#c82333';
                        e.currentTarget.style.transform = 'scale(1.1)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = '#dc3545';
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    );
  }

  // Registration Approval View
  if (activeView === 'registration-approval') {
    return (
      <main className="dashboard-main">
        <div className="dashboard-container" style={{ padding: '40px 20px' }}>
          <BackButton />
          <h2 style={{ fontSize: '2rem', marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '12px' }}><ClipboardList size={28} /> Registration Approval</h2>
          
          {loadingRegistrations ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center',
              color: 'var(--text-color)'
            }}>
              Loading pending registrations...
            </div>
          ) : pendingRegistrations.length === 0 ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center',
              color: 'var(--text-color)'
            }}>
              <p style={{ marginBottom: '10px' }}>No pending registrations</p>
              <p style={{ color: '#999', fontSize: '0.9rem' }}>
                All registration requests have been processed
              </p>
            </div>
          ) : (
            <div style={{
              background: 'var(--secondary-color)',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              overflow: 'hidden'
            }}>
              {/* Table Header */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1.2fr 0.5fr 0.5fr',
                gap: '20px',
                padding: '20px',
                background: 'rgba(7, 100, 241, 0.15)',
                borderBottom: '2px solid var(--primary-color)',
                fontWeight: '700',
                color: 'var(--text-color)',
                fontSize: '0.95rem'
              }}>
                <div>Event</div>
                <div>Username / Team</div>
                <div></div>
                <div></div>
              </div>

              {/* Table Rows */}
              {pendingRegistrations.map((registration, index) => (
                <div key={registration.id} style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1.2fr 0.5fr 0.5fr',
                  gap: '20px',
                  padding: '20px',
                  borderBottom: index < pendingRegistrations.length - 1 ? '1px solid rgba(7, 100, 241, 0.3)' : 'none',
                  alignItems: 'center'
                }}>
                  {/* Event */}
                  <div style={{ color: 'var(--text-color)', fontSize: '0.95rem' }}>
                    {registration.eventName}
                  </div>

                  {/* Username or Team Name */}
                  <div style={{ color: 'var(--text-color)', fontSize: '0.95rem' }}>
                    {registration.user_role === 'team_leader' && registration.team_name
                      ? registration.team_name
                      : registration.username}
                  </div>

                  {/* Approve Button */}
                  <button
                    onClick={() => handleApproveRegistration(registration.id)}
                    style={{
                      padding: '10px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#28a745',
                      color: 'white',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      transition: 'all 0.2s ease',
                      width: '100%'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = '#218838';
                      e.currentTarget.style.transform = 'scale(1.05)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = '#28a745';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    Approve
                  </button>

                  {/* Deny Button */}
                  <button
                    onClick={() => handleDenyRegistration(registration.id)}
                    style={{
                      padding: '10px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#dc3545',
                      color: 'white',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      transition: 'all 0.2s ease',
                      width: '100%'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = '#c82333';
                      e.currentTarget.style.transform = 'scale(1.05)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = '#dc3545';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    Deny
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    );
  }

  // Participants Management View
  if (activeView === 'participants') {
    return (
      <main className="dashboard-main">
        <div className="dashboard-container" style={{ padding: '40px 20px' }}>
          <button
            onClick={() => {
              setActiveView('my-events');
              setCurrentEventForTournament(null);
              setAllEventRegistrations([]);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'transparent',
              border: 'none',
              color: 'var(--primary-color)',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '600',
              marginBottom: '20px',
              transition: 'all 0.2s ease',
              padding: '0'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateX(-4px)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            <ArrowLeft size={20} /> Back to Events
          </button>

          <h2 style={{ fontSize: '2rem', marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Users size={28} /> Event Participants - {currentEventForTournament?.name}
          </h2>

          {loadingEventRegistrations ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center',
              color: 'var(--text-color)'
            }}>
              Loading registrations...
            </div>
          ) : allEventRegistrations.length === 0 ? (
            <div style={{
              background: 'var(--secondary-color)',
              padding: '40px',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              textAlign: 'center',
              color: 'var(--text-color)'
            }}>
              No registrations for this event
            </div>
          ) : (
            <div style={{
              background: 'var(--secondary-color)',
              borderRadius: '12px',
              border: '2px solid var(--primary-color)',
              overflow: 'hidden'
            }}>
              {/* Table Header */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1.2fr 1.5fr',
                gap: '20px',
                padding: '20px',
                background: 'rgba(7, 100, 241, 0.15)',
                borderBottom: '2px solid var(--primary-color)',
                fontWeight: '700',
                color: 'var(--text-color)',
                fontSize: '0.95rem'
              }}>
                <div>User/Team</div>
                <div>Status</div>
                <div style={{ textAlign: 'center' }}>Change Status</div>
              </div>

              {/* Table Rows */}
              {allEventRegistrations.map((registration, index) => (
                <div key={registration.id} style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1.2fr 1.5fr',
                  gap: '20px',
                  padding: '20px',
                  borderBottom: index < allEventRegistrations.length - 1 ? '1px solid rgba(7, 100, 241, 0.3)' : 'none',
                  alignItems: 'center'
                }}>
                  {/* User/Team Name */}
                  <div style={{ color: 'var(--text-color)', fontSize: '0.95rem' }}>
                    {registration.user_role === 'team_leader' && registration.team_name
                      ? registration.team_name
                      : registration.username}
                  </div>

                  {/* Current Status */}
                  <div style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    textAlign: 'center',
                    fontWeight: '600',
                    fontSize: '0.85rem',
                    background: registration.status === 'approved' ? 'rgba(40, 167, 69, 0.2)' :
                                registration.status === 'rejected' ? 'rgba(220, 53, 69, 0.2)' :
                                'rgba(255, 193, 7, 0.2)',
                    color: registration.status === 'approved' ? '#28a745' :
                           registration.status === 'rejected' ? '#dc3545' :
                           '#ffc107'
                  }}>
                    {registration.status.charAt(0).toUpperCase() + registration.status.slice(1)}
                  </div>

                  {/* Status Change Buttons */}
                  <div style={{
                    display: 'flex',
                    gap: '8px',
                    justifyContent: 'center',
                    flexWrap: 'wrap'
                  }}>
                    {registration.status !== 'approved' && (
                      <button
                        onClick={() => handleChangeRegistrationStatus(registration, 'approved')}
                        style={{
                          width: '90px',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#28a745',
                          color: 'white',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          fontWeight: '600',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = '#218838';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = '#28a745';
                        }}
                      >
                        Approve
                      </button>
                    )}
                    {registration.status !== 'rejected' && (
                      <button
                        onClick={() => handleChangeRegistrationStatus(registration, 'rejected')}
                        style={{
                          width: '90px',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#dc3545',
                          color: 'white',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          fontWeight: '600',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = '#c82333';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = '#dc3545';
                        }}
                      >
                        Reject
                      </button>
                    )}
                    {registration.status !== 'pending' && (
                      <button
                        onClick={() => handleChangeRegistrationStatus(registration, 'pending')}
                        style={{
                          width: '90px',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#ffc107',
                          color: '#000',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          fontWeight: '600',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = '#e0a800';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = '#ffc107';
                        }}
                      >
                        Pending
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    );
  }
};
