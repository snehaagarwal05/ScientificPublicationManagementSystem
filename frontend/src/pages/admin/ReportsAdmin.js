
import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import { adminAPI } from '../../utils/api';
import { FiPieChart, FiBarChart2, FiTrendingUp } from 'react-icons/fi';

const ReportsAdmin = () => {
  const [officeOccupancy, setOfficeOccupancy] = useState([]);
  const [editorialLoad, setEditorialLoad] = useState([]);
  const [publishingTrend, setPublishingTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const [occupancy, editorial, trend] = await Promise.all([
        adminAPI.getOfficeOccupancyReport(),
        adminAPI.getEditorialLoadReport(),
        adminAPI.getPublishingTrendReport()
      ]);
      setOfficeOccupancy(occupancy.data.data);
      setEditorialLoad(editorial.data.data);
      setPublishingTrend(trend.data.data);
    } catch (error) {
      console.error('Error loading reports:', error);
      alert('Error loading reports');
    } finally {
      setLoading(false);
    }
  };

  const occupancyColumns = [
    { header: 'Office Number', accessor: 'Office_Number' },
    { header: 'Address', accessor: 'Address' },
    { header: 'Researcher Count', accessor: 'Researcher_Count' }
  ];

  const editorialColumns = [
    { header: 'Employee ID', accessor: 'Employee_ID' },
    { header: 'Researcher Name', accessor: 'Researcher_Name' },
    { header: 'Office Number', accessor: 'Office_Number' },
    { header: 'Journals Edited', accessor: 'Journals_Edited' }
  ];

  const trendColumns = [
    { header: 'Format', accessor: 'Format' },
    { header: 'Count', accessor: 'Count' },
    { 
      header: 'Percentage', 
      render: (row) => `${row.Percentage}%`
    }
  ];

  if (loading) {
    return <div className="loading">Loading reports...</div>;
  }

  return (
    <div className="admin-content">
      <h2 className="page-title">System Reports & Analytics</h2>
      <p className="page-subtitle">Comprehensive insights into the publication system</p>

      <Card title="Report 1: Office Occupancy Analysis">
        <div className="report-header">
          <FiBarChart2 className="report-icon" />
          <p className="report-description">
            Analysis of researcher distribution across offices
          </p>
        </div>
        <Table columns={occupancyColumns} data={officeOccupancy} />
      </Card>

      <Card title="Report 2: Editorial Load Analysis">
        <div className="report-header">
          <FiTrendingUp className="report-icon" />
          <p className="report-description">
            Number of journals managed by each researcher
          </p>
        </div>
        <Table columns={editorialColumns} data={editorialLoad} />
      </Card>

      <Card title="Report 3: Digital Publishing Trend">
        <div className="report-header">
          <FiPieChart className="report-icon" />
          <p className="report-description">
            Distribution of journal formats (Print vs Digital)
          </p>
        </div>
        <Table columns={trendColumns} data={publishingTrend} />
        
        <div className="trend-visual">
          {publishingTrend.map((item) => (
            <div key={item.Format} className="trend-item">
              <div className="trend-label">
                <span className={`trend-badge trend-${item.Format.toLowerCase()}`}>
                  {item.Format}
                </span>
                <span className="trend-count">{item.Count} journals</span>
              </div>
              <div className="trend-bar-container">
                <div 
                  className={`trend-bar trend-bar-${item.Format.toLowerCase()}`}
                  style={{ width: `${item.Percentage}%` }}
                >
                  <span className="trend-percentage">{item.Percentage}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default ReportsAdmin;