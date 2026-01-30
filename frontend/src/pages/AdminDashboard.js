import React, { useState } from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { FiUsers, FiBook, FiFileText, FiTool, FiBarChart2, FiHome } from 'react-icons/fi';
import ResearchersAdmin from './admin/ResearchersAdmin';
import OfficesAdmin from './admin/OfficesAdmin';
import JournalsAdmin from './admin/JournalsAdmin';
import PapersAdmin from './admin/PapersAdmin';
import EquipmentAdmin from './admin/EquipmentAdmin';
import ReportsAdmin from './admin/ReportsAdmin';
import './AdminDashboard.css';

const AdminDashboard = () => {
  return (
    <div className="admin-dashboard">
      <Navbar title="Admin Dashboard" />
      <div className="admin-layout">
        <Sidebar />
        <main className="admin-main">
          <Routes>
            <Route path="/" element={<AdminOverview />} />
            <Route path="/researchers" element={<ResearchersAdmin />} />
            <Route path="/offices" element={<OfficesAdmin />} />
            <Route path="/journals" element={<JournalsAdmin />} />
            <Route path="/papers" element={<PapersAdmin />} />
            <Route path="/equipment" element={<EquipmentAdmin />} />
            <Route path="/reports" element={<ReportsAdmin />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

const Sidebar = () => {
  const menuItems = [
    { path: '/admin/researchers', icon: <FiUsers />, label: 'Researchers' },
    { path: '/admin/offices', icon: <FiHome />, label: 'Offices' },
    { path: '/admin/journals', icon: <FiBook />, label: 'Journals' },
    { path: '/admin/papers', icon: <FiFileText />, label: 'Research Papers' },
    { path: '/admin/equipment', icon: <FiTool />, label: 'Equipment' },
    { path: '/admin/reports', icon: <FiBarChart2 />, label: 'Reports' }
  ];

  return (
    <aside className="admin-sidebar">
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

const AdminOverview = () => {
  return (
    <div className="admin-content">
      <h2 className="page-title">Welcome to Admin Dashboard</h2>
      <p className="page-subtitle">Manage all aspects of the scientific publication system</p>
      
      <div className="overview-grid">
        <NavLink to="/admin/researchers" className="overview-card overview-card-purple">
          <FiUsers className="overview-icon" />
          <h3>Researchers</h3>
          <p>Manage researcher profiles and assignments</p>
        </NavLink>

        <NavLink to="/admin/offices" className="overview-card overview-card-blue">
          <FiHome className="overview-icon" />
          <h3>Offices</h3>
          <p>Manage office locations and details</p>
        </NavLink>

        <NavLink to="/admin/journals" className="overview-card overview-card-green">
          <FiBook className="overview-icon" />
          <h3>Journals</h3>
          <p>Manage scientific journals</p>
        </NavLink>

        <NavLink to="/admin/papers" className="overview-card overview-card-orange">
          <FiFileText className="overview-icon" />
          <h3>Research Papers</h3>
          <p>Manage research publications</p>
        </NavLink>

        <NavLink to="/admin/equipment" className="overview-card overview-card-teal">
          <FiTool className="overview-icon" />
          <h3>Equipment</h3>
          <p>Manage lab equipment catalog</p>
        </NavLink>

        <NavLink to="/admin/reports" className="overview-card overview-card-red">
          <FiBarChart2 className="overview-icon" />
          <h3>Reports</h3>
          <p>View system analytics and reports</p>
        </NavLink>
      </div>
    </div>
  );
};

export default AdminDashboard;