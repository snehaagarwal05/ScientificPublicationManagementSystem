import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { adminAPI } from '../../utils/api';
import { FiPlus, FiEdit, FiTrash2, FiFileText, FiEye } from 'react-icons/fi';

const JournalsAdmin = () => {
  const [journals, setJournals] = useState([]);
  const [researchers, setResearchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedJournal, setSelectedJournal] = useState(null);
  const [journalPapers, setJournalPapers] = useState([]);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    volume_identifier: '',
    format: 'Digital',
    publication_date: '',
    editor_chief_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [journalsRes, researchersRes] = await Promise.all([
        adminAPI.getJournals(),
        adminAPI.getResearchers()
      ]);
      setJournals(journalsRes.data.data);
      setResearchers(researchersRes.data.data);
    } catch (error) {
      alert('Error loading data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewPapers = async (journal) => {
    setSelectedJournal(journal);
    try {
      const response = await adminAPI.getJournalPapers(journal.Journal_ID);
      setJournalPapers(response.data.data);
      setDetailModalOpen(true);
    } catch (error) {
      alert('Error loading journal papers');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await adminAPI.updateJournal(editingItem.Journal_ID, formData);
        alert('Journal updated successfully');
      } else {
        await adminAPI.createJournal(formData);
        alert('Journal created successfully');
      }
      setModalOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure? This will fail if papers exist.')) return;
    try {
      await adminAPI.deleteJournal(id);
      alert('Journal deleted successfully');
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Delete failed');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      title: item.Title,
      volume_identifier: item.Volume_Identifier,
      format: item.Format,
      publication_date: item.Publication_Date.split('T')[0],
      editor_chief_id: item.Editor_Chief_ID
    });
    setModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      volume_identifier: '',
      format: 'Digital',
      publication_date: '',
      editor_chief_id: ''
    });
    setEditingItem(null);
  };

  const columns = [
    { header: 'ID', accessor: 'Journal_ID' },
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
    },
    { header: 'Editor-in-Chief', accessor: 'Editor_Name' }
  ];

  const paperColumns = [
    { header: 'Paper ID', accessor: 'Paper_ID' },
    { header: 'Title', accessor: 'Paper_Title' },
    { 
      header: 'Lead Author', 
      render: (row) => (
        <div>
          <strong>{row.Lead_Author_Name}</strong>
          <br />
          <small className="text-muted">ID: {row.Lead_Author_ID}</small>
        </div>
      )
    },
    { 
      header: 'Co-Authors', 
      render: (row) => (
        <div>
          {row.Co_Authors_Count > 0 ? (
            <span className="badge badge-purple">{row.Co_Authors_Count} Co-Authors</span>
          ) : (
            <span className="text-muted">None</span>
          )}
        </div>
      )
    },
    { 
      header: 'Publication Date', 
      render: (row) => new Date(row.Publication_Date).toLocaleDateString()
    }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="admin-content">
      <Card 
        title="Journals Management"
        actions={
          <Button onClick={() => { resetForm(); setModalOpen(true); }}>
            <FiPlus /> Add Journal
          </Button>
        }
      >
        <Table 
          columns={columns}
          data={journals}
          actions={(row) => (
            <>
              <Button 
                size="small" 
                variant="primary" 
                onClick={() => handleViewPapers(row)}
              >
                <FiFileText /> View Papers
              </Button>
              <Button size="small" variant="secondary" onClick={() => handleEdit(row)}>
                <FiEdit /> Edit
              </Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.Journal_ID)}>
                <FiTrash2 /> Delete
              </Button>
            </>
          )}
        />
      </Card>

      {/* Add/Edit Journal Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Edit Journal' : 'Add Journal'}
        size="large"
      >
        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Volume Identifier *</label>
            <input
              type="text"
              value={formData.volume_identifier}
              onChange={(e) => setFormData({...formData, volume_identifier: e.target.value})}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Format *</label>
            <select
              value={formData.format}
              onChange={(e) => setFormData({...formData, format: e.target.value})}
              required
              className="form-input"
            >
              <option value="Digital">Digital</option>
              <option value="Print">Print</option>
            </select>
          </div>

          <div className="form-group">
            <label>Publication Date *</label>
            <input
              type="date"
              value={formData.publication_date}
              onChange={(e) => setFormData({...formData, publication_date: e.target.value})}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Editor-in-Chief *</label>
            <select
              value={formData.editor_chief_id}
              onChange={(e) => setFormData({...formData, editor_chief_id: e.target.value})}
              required
              className="form-input"
            >
              <option value="">Select Editor</option>
              {researchers.map((r) => (
                <option key={r.Employee_ID} value={r.Employee_ID}>
                  {r.Name} (ID: {r.Employee_ID})
                </option>
              ))}
            </select>
          </div>

          <div className="form-actions">
            <Button type="submit" variant="primary">
              {editingItem ? 'Update' : 'Create'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => { setModalOpen(false); resetForm(); }}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Journal Papers Detail Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedJournal(null);
          setJournalPapers([]);
        }}
        title={`Papers in: ${selectedJournal?.Title}`}
        size="large"
      >
        <div className="journal-detail">
          <div className="journal-info-grid">
            <div className="info-item">
              <strong>Journal ID:</strong>
              <span>{selectedJournal?.Journal_ID}</span>
            </div>
            <div className="info-item">
              <strong>Volume:</strong>
              <span>{selectedJournal?.Volume_Identifier}</span>
            </div>
            <div className="info-item">
              <strong>Format:</strong>
              <span className={`badge ${selectedJournal?.Format === 'Digital' ? 'badge-blue' : 'badge-orange'}`}>
                {selectedJournal?.Format}
              </span>
            </div>
            <div className="info-item">
              <strong>Editor-in-Chief:</strong>
              <span>{selectedJournal?.Editor_Name}</span>
            </div>
            <div className="info-item">
              <strong>Publication Date:</strong>
              <span>{selectedJournal ? new Date(selectedJournal.Publication_Date).toLocaleDateString() : ''}</span>
            </div>
            <div className="info-item">
              <strong>Total Papers:</strong>
              <span className="badge badge-purple">{journalPapers.length}</span>
            </div>
          </div>

          <hr className="my-20" />

          <h4>Research Papers</h4>
          
          {journalPapers.length === 0 ? (
            <p className="no-data-text">No papers published in this journal yet</p>
          ) : (
            <Table 
              columns={paperColumns}
              data={journalPapers}
              actions={(row) => (
                <Button 
                  size="small" 
                  variant="secondary"
                  onClick={() => window.open(`#/admin/papers`, '_self')}
                >
                  <FiEye /> View Details
                </Button>
              )}
            />
          )}
        </div>
      </Modal>
    </div>
  );
};

export default JournalsAdmin;