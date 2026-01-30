
import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Table from '../components/Table';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { officeAPI } from '../utils/api';
import { FiUsers, FiEye } from 'react-icons/fi';
import './OfficeDashboard.css';

const OfficeDashboard = () => {
  return (
    <div className="dashboard-container">
      <Navbar title="Office Dashboard" />
      <Routes>
        <Route path="/" element={<OfficeOverview />} />
        <Route path="/researchers" element={<ResearchersList />} />
        <Route path="/researchers/:id" element={<ResearcherDetail />} />
      </Routes>
    </div>
  );
};

const OfficeOverview = () => {
  const [office, setOffice] = useState(null);
  const [researchers, setResearchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [officeRes, researchersRes] = await Promise.all([
        officeAPI.getProfile(),
        officeAPI.getResearchers()
      ]);
      setOffice(officeRes.data.data);
      setResearchers(researchersRes.data.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-content">
      <div className="stats-grid">
        <Card className="stat-card stat-card-purple">
          <div className="stat-content">
            <FiUsers className="stat-icon" />
            <div>
              <p className="stat-label">Total Researchers</p>
              <h2 className="stat-value">{researchers.length}</h2>
            </div>
          </div>
        </Card>

        <Card className="stat-card stat-card-green">
          <div className="stat-content">
            <div>
              <p className="stat-label">Office Address</p>
              <h3 className="stat-value-small">{office?.Address}</h3>
            </div>
          </div>
        </Card>

        <Card className="stat-card stat-card-blue">
          <div className="stat-content">
            <div>
              <p className="stat-label">Phone Extension</p>
              <h3 className="stat-value-small">{office?.Phone_Extension}</h3>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Your Researchers">
        <Button onClick={() => navigate('/office/researchers')} variant="primary">
          View All Researchers
        </Button>
      </Card>
    </div>
  );
};

const ResearchersList = () => {
  const [researchers, setResearchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadResearchers();
  }, []);

  const loadResearchers = async () => {
    try {
      const response = await officeAPI.getResearchers();
      setResearchers(response.data.data);
    } catch (error) {
      console.error('Error loading researchers:', error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: 'Employee ID', accessor: 'Employee_ID' },
    { header: 'Name', accessor: 'Name' },
    { 
      header: 'Editor-in-Chief', 
      render: (row) => (
        <span className={`badge ${row.Is_Editor_Chief ? 'badge-success' : 'badge-gray'}`}>
          {row.Is_Editor_Chief ? 'Yes' : 'No'}
        </span>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-content">
      <Card title="Researchers Directory">
        <Table 
          columns={columns} 
          data={researchers}
          actions={(row) => (
            <Button 
              size="small" 
              variant="primary"
              onClick={() => navigate(`/office/researchers/${row.Employee_ID}`)}
            >
              <FiEye /> View Details
            </Button>
          )}
        />
      </Card>
    </div>
  );
};

const ResearcherDetail = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const employeeId = window.location.pathname.split('/').pop();

  useEffect(() => {
    loadResearcherDetail();
  }, [employeeId]);

  const loadResearcherDetail = async () => {
    try {
      const response = await officeAPI.getResearcherDetail(employeeId);
      setData(response.data.data);
    } catch (error) {
      console.error('Error loading researcher detail:', error);
      alert(error.response?.data?.message || 'Error loading researcher details');
      navigate('/office/researchers');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  const profile = data?.profile;
  const journals = data?.journals || [];
  const papers = data?.papers || [];
  const equipment = data?.equipment || [];

  return (
    <div className="dashboard-content">
      <Button onClick={() => navigate('/office/researchers')} variant="secondary">
        ← Back to Researchers
      </Button>

      <Card title="Researcher Profile" className="mt-20">
        <div className="profile-grid">
          <div className="profile-item">
            <strong>Employee ID:</strong> {profile?.Employee_ID}
          </div>
          <div className="profile-item">
            <strong>Name:</strong> {profile?.Name}
          </div>
          <div className="profile-item">
            <strong>Editor-in-Chief:</strong> 
            <span className={`badge ${profile?.Is_Editor_Chief ? 'badge-success' : 'badge-gray'}`}>
              {profile?.Is_Editor_Chief ? 'Yes' : 'No'}
            </span>
          </div>
          <div className="profile-item">
            <strong>Office:</strong> {profile?.Address}
          </div>
          <div className="profile-item">
            <strong>Phone:</strong> {profile?.Phone_Extension}
          </div>
        </div>
      </Card>

      <Card title="Journals as Editor-in-Chief">
        {journals.length === 0 ? (
          <p className="no-data-text">No journals found</p>
        ) : (
          <div className="list-grid">
            {journals.map((journal) => (
              <div key={journal.Journal_ID} className="list-item">
                <h4>{journal.Title}</h4>
                <p><strong>Volume:</strong> {journal.Volume_Identifier}</p>
                <p><strong>Format:</strong> 
                  <span className={`badge ${journal.Format === 'Digital' ? 'badge-blue' : 'badge-orange'}`}>
                    {journal.Format}
                  </span>
                </p>
                <p><strong>Published:</strong> {new Date(journal.Publication_Date).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Research Papers">
        {papers.length === 0 ? (
          <p className="no-data-text">No papers found</p>
        ) : (
          <div className="list-grid">
            {papers.map((paper) => (
              <div key={paper.Paper_ID} className="list-item">
                <h4>{paper.Title}</h4>
                <p><strong>Role:</strong> 
                  <span className={`badge ${paper.Author_Role === 'Lead' ? 'badge-purple' : 'badge-gray'}`}>
                    {paper.Author_Role}
                  </span>
                </p>
                <p><strong>Journal:</strong> {paper.Journal_Title}</p>
                <p><strong>Published:</strong> {new Date(paper.Publication_Date).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Lab Equipment Skills">
        {equipment.length === 0 ? (
          <p className="no-data-text">No equipment skills found</p>
        ) : (
          <div className="list-grid">
            {equipment.map((eq) => (
              <div key={eq.Equipment_ID} className="list-item">
                <h4>{eq.Equipment_Name}</h4>
                <p><strong>Calibration:</strong> {eq.Primary_Calibration}</p>
                <p><strong>Proficiency:</strong> 
                  <span className={`badge badge-${getProficiencyColor(eq.Proficiency_Level)}`}>
                    {eq.Proficiency_Level}
                  </span>
                </p>
                {eq.Certified_Date && (
                  <p><strong>Certified:</strong> {new Date(eq.Certified_Date).toLocaleDateString()}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

const getProficiencyColor = (level) => {
  switch (level) {
    case 'Expert': return 'purple';
    case 'Advanced': return 'blue';
    case 'Intermediate': return 'green';
    case 'Beginner': return 'orange';
    default: return 'gray';
  }
};

export default OfficeDashboard;
