import React, { useState, useEffect } from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import { researcherAPI } from '../utils/api';
import { FiUser, FiFileText, FiTool, FiBook } from 'react-icons/fi';
import './ResearcherDashboard.css';
import ResearcherProfile from './researcher/ResearcherProfile';
import ResearcherPapers from './researcher/ResearcherPapers';
import ResearcherSkills from './researcher/ResearcherSkills';
import ResearcherJournals from './researcher/ResearcherJournals';

const ResearcherDashboard = () => {
  return (
    <div className="researcher-dashboard">
      <Navbar title="Researcher Dashboard" />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-main">
          <Routes>
            <Route path="/" element={<ResearcherOverview />} />
            <Route path="/profile" element={<ResearcherProfile />} />
            <Route path="/papers" element={<ResearcherPapers />} />
            <Route path="/skills" element={<ResearcherSkills />} />
            <Route path="/journals" element={<ResearcherJournals />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

const Sidebar = () => {
  const menuItems = [
    { path: '/researcher/profile', icon: <FiUser />, label: 'My Profile' },
    { path: '/researcher/papers', icon: <FiFileText />, label: 'My Papers' },
    { path: '/researcher/skills', icon: <FiTool />, label: 'Equipment Skills' },
    { path: '/researcher/journals', icon: <FiBook />, label: 'My Journals' }
  ];

  return (
    <aside className="dashboard-sidebar">
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

const ResearcherOverview = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await researcherAPI.getStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard-content">
      <h2 className="page-title">Welcome Back!</h2>
      <p className="page-subtitle">Manage your research portfolio</p>
      
      <div className="stats-grid">
        <Card className="stat-card stat-card-purple">
          <div className="stat-content">
            <FiFileText className="stat-icon" />
            <div>
              <p className="stat-label">Total Papers</p>
              <h2 className="stat-value">{stats?.total_papers || 0}</h2>
            </div>
          </div>
        </Card>

        <Card className="stat-card stat-card-blue">
          <div className="stat-content">
            <FiFileText className="stat-icon" />
            <div>
              <p className="stat-label">Lead Author Papers</p>
              <h2 className="stat-value">{stats?.lead_papers || 0}</h2>
            </div>
          </div>
        </Card>

        <Card className="stat-card stat-card-green">
          <div className="stat-content">
            <FiTool className="stat-icon" />
            <div>
              <p className="stat-label">Equipment Skills</p>
              <h2 className="stat-value">{stats?.equipment_skills || 0}</h2>
            </div>
          </div>
        </Card>

        <Card className="stat-card stat-card-orange">
          <div className="stat-content">
            <FiBook className="stat-icon" />
            <div>
              <p className="stat-label">Journals Edited</p>
              <h2 className="stat-value">{stats?.journals_edited || 0}</h2>
            </div>
          </div>
        </Card>
      </div>

      <div className="overview-grid">
        <NavLink to="/researcher/profile" className="overview-card overview-card-purple">
          <FiUser className="overview-icon" />
          <h3>My Profile</h3>
          <p>View and update your researcher profile</p>
        </NavLink>

        <NavLink to="/researcher/papers" className="overview-card overview-card-blue">
          <FiFileText className="overview-icon" />
          <h3>My Papers</h3>
          <p>Manage your research publications</p>
        </NavLink>

        <NavLink to="/researcher/skills" className="overview-card overview-card-green">
          <FiTool className="overview-icon" />
          <h3>Equipment Skills</h3>
          <p>Manage your lab equipment proficiencies</p>
        </NavLink>

        <NavLink to="/researcher/journals" className="overview-card overview-card-orange">
          <FiBook className="overview-icon" />
          <h3>My Journals</h3>
          <p>View journals you edit and publish in</p>
        </NavLink>
      </div>
    </div>
  );
};

export default ResearcherDashboard;