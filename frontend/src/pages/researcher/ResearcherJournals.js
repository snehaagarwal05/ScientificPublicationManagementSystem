import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import { researcherAPI } from '../../utils/api';

const ResearcherJournals = () => {
  const [editedJournals, setEditedJournals] = useState([]);
  const [publishedJournals, setPublishedJournals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadJournals();
  }, []);

  const loadJournals = async () => {
    try {
      const response = await researcherAPI.getMyJournals();
      const data = response.data.data;
      setEditedJournals(data.edited_journals || []);
      setPublishedJournals(data.published_journals || []);
    } catch (error) {
      alert('Error loading journals');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: 'Title', accessor: 'Title' },
    { header: 'Volume', accessor: 'Volume_Identifier' },
    { 
      header: 'Format', 
      render: (row) => (
        <span className={`badge ${row.Format === 'Digital' ? 'badge-blue' : 'badge-orange'}`}>
          {row.Format}
        </span>
      )
    },
    { 
      header: 'Publication Date', 
      render: (row) => new Date(row.Publication_Date).toLocaleDateString()
    }
  ];

  const editorColumns = [
    ...columns,
    { header: 'Editor Status', render: () => <span className="badge badge-success">Editor-in-Chief</span> }
  ];

  const authorColumns = [
    ...columns,
    { header: 'Papers Published', accessor: 'Paper_Count' }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard-content">
      <Card title="Journals I Edit (Editor-in-Chief)">
        {editedJournals.length === 0 ? (
          <p className="no-data-text">You are not an Editor-in-Chief for any journals</p>
        ) : (
          <>
            <p className="info-text">
              These are journals where you serve as Editor-in-Chief. 
              You cannot create or delete journals from this view.
            </p>
            <Table 
              columns={editorColumns}
              data={editedJournals}
            />
          </>
        )}
      </Card>

      <Card title="Journals I've Published In" className="mt-20">
        {publishedJournals.length === 0 ? (
          <p className="no-data-text">You haven't published papers in any journals yet</p>
        ) : (
          <>
            <p className="info-text">
              These are journals where you have published research papers.
            </p>
            <Table 
              columns={authorColumns}
              data={publishedJournals}
            />
          </>
        )}
      </Card>

      <div className="info-box mt-20">
        <h4>About Journal Visibility</h4>
        <ul>
          <li>You can view journals where you are the Editor-in-Chief</li>
          <li>You can view journals where you have authored papers</li>
          <li>Journal creation and deletion are admin-only operations</li>
          <li>Contact an administrator to be assigned as Editor-in-Chief</li>
        </ul>
      </div>
    </div>
  );
};

export default ResearcherJournals;