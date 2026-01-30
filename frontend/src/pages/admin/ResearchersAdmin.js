// ============================================================
// UPDATED ADMIN CONTROLLER - ResearchersAdmin.js
// ============================================================

import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { adminAPI } from '../../utils/api';
import { FiPlus, FiEdit, FiTrash2, FiKey, FiCopy } from 'react-icons/fi';

const ResearchersAdmin = () => {
  const [researchers, setResearchers] = useState([]);
  const [offices, setOffices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [credentialsModalOpen, setCredentialsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [newCredentials, setNewCredentials] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    is_editor_chief: false,
    office_number: '',
    send_email: false
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [researchersRes, officesRes] = await Promise.all([
        adminAPI.getResearchers(),
        adminAPI.getOffices()
      ]);
      setResearchers(researchersRes.data.data);
      setOffices(officesRes.data.data);
    } catch (error) {
      console.error('Error loading data:', error);
      alert('Error loading data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await adminAPI.updateResearcher(editingItem.Employee_ID, formData);
        alert('Researcher updated successfully');
      } else {
        // Create researcher - this will also create login credentials
        const response = await adminAPI.createResearcher(formData);
        const credentials = response.data.credentials;
        
        // Show generated credentials to admin
        setNewCredentials(credentials);
        setCredentialsModalOpen(true);
      }
      setModalOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleResetPassword = async (employeeId, email) => {
    if (!window.confirm('Reset password for this researcher? A new password will be generated.')) return;
    
    const sendEmail = window.confirm('Do you want to email the new credentials to the researcher?');
    
    try {
      const response = await adminAPI.resetResearcherPassword(employeeId, { send_email: sendEmail });
      setNewCredentials({
        ...response.data.credentials,
        email_sent: response.data.email_sent
      });
      setCredentialsModalOpen(true);
      
      if (response.data.email_sent) {
        alert('Password reset successful! Credentials have been emailed to the researcher.');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Password reset failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this researcher? This will also delete their login credentials.')) return;
    try {
      await adminAPI.deleteResearcher(id);
      alert('Researcher deleted successfully');
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Delete failed');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.Name,
      email: item.Email || '',
      is_editor_chief: item.Is_Editor_Chief,
      office_number: item.Office_Number
    });
    setModalOpen(true);
  };

  const resetForm = () => {
    setFormData({ 
      name: '', 
      email: '',
      is_editor_chief: false, 
      office_number: '',
      send_email: false
    });
    setEditingItem(null);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const columns = [
    { header: 'ID', accessor: 'Employee_ID' },
    { header: 'Name', accessor: 'Name' },
    { header: 'Email', render: (row) => row.Email || 'N/A' },
    { header: 'Username', render: (row) => row.Username || 'Not Created' },
    { 
      header: 'Login Status', 
      render: (row) => (
        <span className={`badge ${row.Has_Login ? 'badge-success' : 'badge-gray'}`}>
          {row.Has_Login ? 'Active' : 'No Login'}
        </span>
      )
    },
    { 
      header: 'Editor-in-Chief', 
      render: (row) => (
        <span className={`badge ${row.Is_Editor_Chief ? 'badge-success' : 'badge-gray'}`}>
          {row.Is_Editor_Chief ? 'Yes' : 'No'}
        </span>
      )
    },
    { header: 'Office', accessor: 'Office_Address' }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="admin-content">
      <Card 
        title="Researchers Management"
        actions={
          <Button onClick={() => { resetForm(); setModalOpen(true); }}>
            <FiPlus /> Add Researcher
          </Button>
        }
      >
        <Table 
          columns={columns}
          data={researchers}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => handleEdit(row)}>
                <FiEdit /> Edit
              </Button>
              {row.Has_Login && (
                <Button 
                  size="small" 
                  variant="warning" 
                  onClick={() => handleResetPassword(row.Employee_ID, row.Email)}
                >
                  <FiKey /> Reset Password
                </Button>
              )}
              <Button size="small" variant="danger" onClick={() => handleDelete(row.Employee_ID)}>
                <FiTrash2 /> Delete
              </Button>
            </>
          )}
        />
      </Card>

      {/* Add/Edit Researcher Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Edit Researcher' : 'Add Researcher'}
      >
        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required
              className="form-input"
              placeholder="researcher@example.com"
            />
            {!editingItem && (
              <small className="field-note">
                This email will be used to generate login credentials
              </small>
            )}
          </div>

          <div className="form-group">
            <label>Office *</label>
            <select
              value={formData.office_number}
              onChange={(e) => setFormData({...formData, office_number: e.target.value})}
              required
              className="form-input"
            >
              <option value="">Select Office</option>
              {offices.map((office) => (
                <option key={office.Office_Number} value={office.Office_Number}>
                  {office.Address}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.is_editor_chief}
                onChange={(e) => setFormData({...formData, is_editor_chief: e.target.checked})}
              />
              <span>Is Editor-in-Chief</span>
            </label>
          </div>

          {!editingItem && (
            <div className="info-box">
              <p><strong>Note:</strong> When you create a new researcher:</p>
              <ul>
                <li>A username and password will be automatically generated</li>
                <li>You will be shown the credentials to share with the researcher</li>
                <li>The researcher can login immediately with these credentials</li>
              </ul>
            </div>
          )}

          {!editingItem && (
            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.send_email}
                  onChange={(e) => setFormData({...formData, send_email: e.target.checked})}
                />
                <span>📧 Send credentials via email after creation</span>
              </label>
              <small className="field-note">
                Credentials will be emailed to: {formData.email || 'No email entered'}
              </small>
            </div>
          )}

          <div className="form-actions">
            <Button type="submit" variant="primary">
              {editingItem ? 'Update' : 'Create'} Researcher
            </Button>
            <Button type="button" variant="secondary" onClick={() => { setModalOpen(false); resetForm(); }}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Credentials Display Modal */}
      <Modal
        isOpen={credentialsModalOpen}
        onClose={() => {
          setCredentialsModalOpen(false);
          setNewCredentials(null);
        }}
        title="Researcher Login Credentials"
        size="medium"
      >
        <div className="credentials-display">
          {newCredentials?.email_sent && (
            <div className="alert alert-success">
              <strong>✅ Email Sent!</strong> Credentials have been sent to {newCredentials.email}
            </div>
          )}
          
          <div className="alert alert-warning">
            <strong>⚠️ Important:</strong> Save these credentials now! They won't be shown again.
          </div>

          <div className="credential-item">
            <label>Username:</label>
            <div className="credential-value">
              <code>{newCredentials?.username}</code>
              <Button 
                size="small" 
                variant="secondary"
                onClick={() => copyToClipboard(newCredentials?.username)}
              >
                <FiCopy /> Copy
              </Button>
            </div>
          </div>

          <div className="credential-item">
            <label>Password:</label>
            <div className="credential-value">
              <code>{newCredentials?.password}</code>
              <Button 
                size="small" 
                variant="secondary"
                onClick={() => copyToClipboard(newCredentials?.password)}
              >
                <FiCopy /> Copy
              </Button>
            </div>
          </div>

          <div className="credential-item">
            <label>Employee ID:</label>
            <div className="credential-value">
              <code>{newCredentials?.employee_id}</code>
            </div>
          </div>

          <div className="info-box mt-20">
            <h4>Next Steps:</h4>
            <ol>
              <li>Copy the username and password above</li>
              <li>Share these credentials securely with the researcher</li>
              <li>The researcher can login at the researcher portal</li>
              <li>They should change their password after first login (future feature)</li>
            </ol>
          </div>

          <div className="form-actions">
            <Button 
              variant="primary" 
              onClick={() => {
                setCredentialsModalOpen(false);
                setNewCredentials(null);
              }}
            >
              I've Saved the Credentials
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ResearchersAdmin;