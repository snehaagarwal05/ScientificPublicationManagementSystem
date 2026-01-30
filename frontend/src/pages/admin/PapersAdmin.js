
import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { adminAPI } from '../../utils/api';
import { FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';

const PapersAdmin = () => {
  const [papers, setPapers] = useState([]);
  const [researchers, setResearchers] = useState([]);
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    abstract: '',
    publication_date: '',
    lead_author_id: '',
    journal_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [papersRes, researchersRes, journalsRes] = await Promise.all([
        adminAPI.getPapers(),
        adminAPI.getResearchers(),
        adminAPI.getJournals()
      ]);
      setPapers(papersRes.data.data);
      setResearchers(researchersRes.data.data);
      setJournals(journalsRes.data.data);
    } catch (error) {
      alert('Error loading data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await adminAPI.updatePaper(editingItem.Paper_ID, formData);
        alert('Paper updated successfully');
      } else {
        await adminAPI.createPaper(formData);
        alert('Paper created successfully');
      }
      setModalOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this paper?')) return;
    try {
      await adminAPI.deletePaper(id);
      alert('Paper deleted successfully');
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Delete failed');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      title: item.Title,
      abstract: item.Abstract || '',
      publication_date: item.Publication_Date.split('T')[0],
      lead_author_id: item.Lead_Author_ID,
      journal_id: item.Journal_ID
    });
    setModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      abstract: '',
      publication_date: '',
      lead_author_id: '',
      journal_id: ''
    });
    setEditingItem(null);
  };

  const columns = [
    { header: 'ID', accessor: 'Paper_ID' },
    { header: 'Title', accessor: 'Title' },
    { header: 'Lead Author', accessor: 'Lead_Author_Name' },
    { header: 'Journal', accessor: 'Journal_Title' },
    { 
      header: 'Publication Date', 
      render: (row) => new Date(row.Publication_Date).toLocaleDateString()
    }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="admin-content">
      <Card 
        title="Research Papers Management"
        actions={
          <Button onClick={() => { resetForm(); setModalOpen(true); }}>
            <FiPlus /> Add Paper
          </Button>
        }
      >
        <Table 
          columns={columns}
          data={papers}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => handleEdit(row)}>
                <FiEdit /> Edit
              </Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.Paper_ID)}>
                <FiTrash2 /> Delete
              </Button>
            </>
          )}
        />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Edit Research Paper' : 'Add Research Paper'}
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
            <label>Abstract</label>
            <textarea
              value={formData.abstract}
              onChange={(e) => setFormData({...formData, abstract: e.target.value})}
              rows="4"
              className="form-input"
            />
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
            <label>Lead Author *</label>
            <select
              value={formData.lead_author_id}
              onChange={(e) => setFormData({...formData, lead_author_id: e.target.value})}
              required
              className="form-input"
            >
              <option value="">Select Author</option>
              {researchers.map((r) => (
                <option key={r.Employee_ID} value={r.Employee_ID}>
                  {r.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Journal *</label>
            <select
              value={formData.journal_id}
              onChange={(e) => setFormData({...formData, journal_id: e.target.value})}
              required
              className="form-input"
            >
              <option value="">Select Journal</option>
              {journals.map((j) => (
                <option key={j.Journal_ID} value={j.Journal_ID}>
                  {j.Title}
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
    </div>
  );
};

export default PapersAdmin;