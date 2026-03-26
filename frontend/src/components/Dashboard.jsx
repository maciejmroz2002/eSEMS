import React, { useEffect, useState } from 'react';
import Navbar from './Navbar';
import ViewerDashboard from './roles/ViewerDashboard';
import PlayerDashboard from './roles/PlayerDashboard';
import OrganizerDashboard from './roles/OrganizerDashboard';
import JudgeDashboard from './roles/JudgeDashboard';
import TeamLeaderDashboard from './roles/TeamLeaderDashboard';
import AdminDashboard from './roles/AdminDashboard';
import '../styles/Dashboard.css';

export default function Dashboard({ user, onLogout, isDarkMode, onToggleDarkMode }) {
  const [highlightedTournament, setHighlightedTournament] = useState(null);
  const [homeClickCount, setHomeClickCount] = useState(0);
  
  const handleHomeClick = () => {
    setHomeClickCount(prev => prev + 1);
  };
  
  // Force navbar to always appear scrolled in dashboard view
  useEffect(() => {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
      navbar.classList.add('scrolled');
    }
    
    // Keep scrolled class active even when scrolling to top
    const scrollListener = () => {
      if (navbar && !navbar.classList.contains('scrolled')) {
        navbar.classList.add('scrolled');
      }
    };
    
    window.addEventListener('scroll', scrollListener);
    return () => {
      window.removeEventListener('scroll', scrollListener);
      if (navbar) {
        navbar.classList.remove('scrolled');
      }
    };
  }, []);
  // Determine which dashboard to show based on user role
  const renderRoleDashboard = () => {
    if (!user?.is_approved) {
      return <ViewerDashboard user={user} onTournamentSelect={setHighlightedTournament} isPending={true} />;
    }
    
    const userRole = user?.role?.toLowerCase() || 'viewer';
    
    switch(userRole) {
      case 'viewer':
        return <ViewerDashboard user={user} onTournamentSelect={setHighlightedTournament} />;
      case 'player':
        return <PlayerDashboard user={user} onTournamentSelect={setHighlightedTournament} />;
      case 'organizer':
        return <OrganizerDashboard user={user} homeClickCount={homeClickCount} />;
      case 'judge':
        return <JudgeDashboard user={user} />;
      case 'team_leader':
      case 'teamleader':
        return <TeamLeaderDashboard user={user} />;
      case 'admin':
      case 'administrator':
        return <AdminDashboard user={user} />;
      default:
        return <ViewerDashboard user={user} />;
    }
  };

  return (
    <div className="dashboard-wrapper" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar 
        user={user}
        onLogout={onLogout}
        highlightedTournament={highlightedTournament}
        onHomeClick={handleHomeClick}
      />
      <div style={{ flex: 1 }}>
        {renderRoleDashboard()}
      </div>
    </div>
  );
}
