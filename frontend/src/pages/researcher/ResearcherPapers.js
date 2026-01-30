import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { researcherAPI } from '../../utils/api';
import { FiPlus, FiUsers, FiEdit, FiTrash2, FiSave } from 'react-icons/fi';

const ResearcherPapers = () => {
  const [papers, setPapers] = useState([]);
  const [journals, setJournals] = useState([]);
  const [coAuthors, setCoAuthors] = useState([]);
  const [researchers, setResearchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [editingPaper, setEditingPaper] = useState(null);
  const [formData, setFormData] = useState({
    researcher_id: '',
    author_role: 'Co-Author',
    contribution_order: ''
  });
  const [editFormData, setEditFormData] = useState({
    title: '',
    abstract: '',
    publication_date: '',
    journal_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [papersRes, researchersRes, journalsRes] = await Promise.all([
        researcherAPI.getMyPapers(),
        researcherAPI.getAllResearchers(),
        researcherAPI.getMyJournals()
      ]);
      setPapers(papersRes.data.data);
      setResearchers(researchersRes.data.data);
      
      // Combine edited and published journals for selection
      const allJournals = [
        ...(journalsRes.data.data.edited_journals || []),
        ...(journalsRes.data.data.published_journals || [])
      ];
      // Remove duplicates
      const uniqueJournals = allJournals.filter((journal, index, self) =>
        index === self.findIndex((j) => j.Journal_ID === journal.Journal_ID)
      );
      setJournals(uniqueJournals);
    } catch (error) {
      alert('Error loading papers');
    } finally {
      setLoading(false);
    }
  };

  const handleManageCoAuthors = async (paper) => {
    setSelectedPaper(paper);
    try {
      const response = await researcherAPI.getPaperCoAuthors(paper.Paper_ID);
      setCoAuthors(response.data.data);
      setModalOpen(true);
    } catch (error) {
      alert('Error loading co-authors');
    }
  };

  const handleEditPaper = (paper) => {
    setEditingPaper(paper);
    setEditFormData({
      title: paper.Title,
      abstract: paper.Abstract || '',
      publication_date: paper.Publication_Date.split('T')[0],
      journal_id: paper.Journal_ID
    });
    setEditModalOpen(true);
  };

  const handleUpdatePaper = async (e) => {
    e.preventDefault();
    try {
      await researcherAPI.updateMyPaper(editingPaper.Paper_ID, editFormData);
      alert('Paper updated successfully');
      setEditModalOpen(false);
      setEditingPaper(null);
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Update failed');
    }
  };

  const handleAddCoAuthor = async (e) => {
    e.preventDefault();
    try {
      await researcherAPI.addCoAuthor(selectedPaper.Paper_ID, formData);
      alert('Co-author added successfully');
      const response = await researcherAPI.getPaperCoAuthors(selectedPaper.Paper_ID);
      setCoAuthors(response.data.data);
      resetForm();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add co-author');
    }
  };

  const handleRemoveCoAuthor = async (researcherId) => {
    if (!window.confirm('Remove this co-author?')) return;
    try {
      await researcherAPI.removeCoAuthor(selectedPaper.Paper_ID, researcherId);
      alert('Co-author removed successfully');
      const response = await researcherAPI.getPaperCoAuthors(selectedPaper.Paper_ID);
      setCoAuthors(response.data.data);
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to remove co-author');
    }
  };

  const handleUpdateRole = async (researcherId, currentRole) => {
    const newRole = currentRole === 'Lead' ? 'Co-Author' : 'Lead';
    
    if (currentRole === 'Lead') {
      alert('Cannot change Lead Author role');
      return;
    }

    try {
      await researcherAPI.updateCoAuthorRole(selectedPaper.Paper_ID, researcherId, { author_role: newRole });
      alert('Author role updated successfully');
      const response = await researcherAPI.getPaperCoAuthors(selectedPaper.Paper_ID);
      setCoAuthors(response.data.data);
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update role');
    }
  };

  const resetForm = () => {
    setFormData({
      researcher_id: '',
      author_role: 'Co-Author',
      contribution_order: ''
    });
  };

  const leadPapers = papers.filter(p => p.My_Role === 'Lead');
  const coAuthoredPapers = papers.filter(p => p.My_Role === 'Co-Author');

  const columns = [
    { header: 'Title', accessor: 'Title' },
    { header: 'Journal', accessor: 'Journal_Title' },
    { 
      header: 'Publication Date', 
      render: (row) => new Date(row.Publication_Date).toLocaleDateString()
    },
    { 
      header: 'My Role', 
      render: (row) => (
        <span className={`badge ${row.My_Role === 'Lead' ? 'badge-purple' : 'badge-blue'}`}>
          {row.My_Role}
        </span>
      )
    }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard-content">
      <Card title={`Lead Author Papers (${leadPapers.length})`}>
        <Table 
          columns={columns}
          data={leadPapers}
          actions={(row) => (
            <>
              <Button 
                size="small" 
                variant="secondary"
                onClick={() => handleEditPaper(row)}
              >
                <FiEdit /> Edit Paper
              </Button>
              <Button 
                size="small" 
                variant="primary"
                onClick={() => handleManageCoAuthors(row)}
              >
                <FiUsers /> Manage Co-Authors
              </Button>
            </>
          )}
        />
      </Card>

      <Card title={`Co-Authored Papers (${coAuthoredPapers.length})`} className="mt-20">
        <Table 
          columns={columns}
          data={coAuthoredPapers}
          actions={(row) => (
            <Button 
              size="small" 
              variant="secondary"
              onClick={() => handleManageCoAuthors(row)}
            >
              <FiUsers /> View Authors
            </Button>
          )}
        />
      </Card>

      {/* Edit Paper Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setEditingPaper(null);
        }}
        title={`Edit Paper - ${editingPaper?.Title}`}
        size="large"
      >
        <form onSubmit={handleUpdatePaper} className="form">
          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              value={editFormData.title}
              onChange={(e) => setEditFormData({...editFormData, title: e.target.value})}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Abstract</label>
            <textarea
              value={editFormData.abstract}
              onChange={(e) => setEditFormData({...editFormData, abstract: e.target.value})}
              rows="4"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Publication Date *</label>
            <input
              type="date"
              value={editFormData.publication_date}
              onChange={(e) => setEditFormData({...editFormData, publication_date: e.target.value})}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Journal *</label>
            <select
              value={editFormData.journal_id}
              onChange={(e) => setEditFormData({...editFormData, journal_id: e.target.value})}
              required
              className="form-input"
            >
              <option value="">Select Journal</option>
              {journals.map((j) => (
                <option key={j.Journal_ID} value={j.Journal_ID}>
                  {j.Title} - {j.Volume_Identifier}
                </option>
              ))}
            </select>
          </div>

          <div className="info-box">
            <p><strong>Note:</strong> You can only edit papers where you are the Lead Author.</p>
          </div>

          <div className="form-actions">
            <Button type="submit" variant="primary">
              <FiSave /> Update Paper
            </Button>
            <Button 
              type="button" 
              variant="secondary" 
              onClick={() => {
                setEditModalOpen(false);
                setEditingPaper(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manage Co-Authors Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelectedPaper(null);
          resetForm();
        }}
        title={`Manage Co-Authors - ${selectedPaper?.Title}`}
        size="large"
      >
        <div className="coauthor-management">
          <h4>Current Authors</h4>
          <div className="coauthor-list">
            {coAuthors.map((author) => (
              <div key={author.Researcher_ID} className="coauthor-item">
                <div className="coauthor-info">
                  <strong>{author.Researcher_Name}</strong>
                  <span className={`badge ${author.Author_Role === 'Lead' ? 'badge-purple' : 'badge-blue'}`}>
                    {author.Author_Role}
                  </span>
                  <span className="text-muted">Order: {author.Contribution_Order}</span>
                </div>
                <div className="coauthor-actions">
                  {author.Author_Role !== 'Lead' && selectedPaper?.My_Role === 'Lead' && (
                    <>
                      <Button 
                        size="small" 
                        variant="secondary"
                        onClick={() => handleUpdateRole(author.Researcher_ID, author.Author_Role)}
                      >
                        <FiEdit /> Change Role
                      </Button>
                      <Button 
                        size="small" 
                        variant="danger"
                        onClick={() => handleRemoveCoAuthor(author.Researcher_ID)}
                      >
                        <FiTrash2 /> Remove
                      </Button>
                    </>
                  )}
                  {author.Author_Role === 'Lead' && (
                    <span className="text-muted">(Cannot modify Lead Author)</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {selectedPaper?.My_Role === 'Lead' && (
            <>
              <hr className="my-20" />
              <h4>Add Co-Author</h4>
              <form onSubmit={handleAddCoAuthor} className="form">
                <div className="form-group">
                  <label>Researcher *</label>
                  <select
                    value={formData.researcher_id}
                    onChange={(e) => setFormData({...formData, researcher_id: e.target.value})}
                    required
                    className="form-input"
                  >
                    <option value="">Select Researcher</option>
                    {researchers
                      .filter(r => !coAuthors.find(ca => ca.Researcher_ID === r.Employee_ID))
                      .map((r) => (
                        <option key={r.Employee_ID} value={r.Employee_ID}>
                          {r.Name}
                        </option>
                      ))
                    }
                  </select>
                </div>

                <div className="form-group">
                  <label>Author Role *</label>
                  <select
                    value={formData.author_role}
                    onChange={(e) => setFormData({...formData, author_role: e.target.value})}
                    required
                    className="form-input"
                  >
                    <option value="Co-Author">Co-Author</option>
                  </select>
                  <small className="field-note">Lead Author role cannot be assigned here</small>
                </div>

                <div className="form-group">
                  <label>Contribution Order</label>
                  <input
                    type="number"
                    value={formData.contribution_order}
                    onChange={(e) => setFormData({...formData, contribution_order: e.target.value})}
                    className="form-input"
                    min="1"
                  />
                </div>

                <div className="form-actions">
                  <Button type="submit" variant="primary">
                    <FiPlus /> Add Co-Author
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default ResearcherPapers;