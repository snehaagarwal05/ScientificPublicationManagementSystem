import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { researcherAPI } from '../../utils/api';
import { FiEdit, FiSave, FiX } from 'react-icons/fi';

const ResearcherProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ name: '' });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await researcherAPI.getProfile();
      setProfile(response.data.data);
      setFormData({ name: response.data.data.Name });
    } catch (error) {
      alert('Error loading profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await researcherAPI.updateProfile(formData);
      alert('Profile updated successfully');
      setEditing(false);
      loadProfile();
    } catch (error) {
      alert(error.response?.data?.message || 'Update failed');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard-content">
      <Card 
        title="My Profile"
        actions={
          !editing && (
            <Button onClick={() => setEditing(true)} size="small">
              <FiEdit /> Edit Profile
            </Button>
          )
        }
      >
        {editing ? (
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

            <div className="form-actions">
              <Button type="submit" variant="primary">
                <FiSave /> Save Changes
              </Button>
              <Button 
                type="button" 
                variant="secondary" 
                onClick={() => {
                  setEditing(false);
                  setFormData({ name: profile.Name });
                }}
              >
                <FiX /> Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="profile-grid">
            <div className="profile-item">
              <strong>Employee ID:</strong>
              <span className="read-only">{profile?.Employee_ID}</span>
              <span className="field-note">(Read-only)</span>
            </div>
            <div className="profile-item">
              <strong>Name:</strong>
              <span>{profile?.Name}</span>
            </div>
            <div className="profile-item">
              <strong>Editor-in-Chief Status:</strong>
              <span className={`badge ${profile?.Is_Editor_Chief ? 'badge-success' : 'badge-gray'}`}>
                {profile?.Is_Editor_Chief ? 'Yes' : 'No'}
              </span>
              <span className="field-note">(Read-only)</span>
            </div>
          </div>
        )}
      </Card>

      <Card title="Office Assignment" className="mt-20">
        <div className="profile-grid">
          <div className="profile-item">
            <strong>Office Number:</strong>
            <span className="read-only">{profile?.Office_Number}</span>
            <span className="field-note">(Read-only)</span>
          </div>
          <div className="profile-item">
            <strong>Address:</strong>
            <span className="read-only">{profile?.Address}</span>
            <span className="field-note">(Read-only)</span>
          </div>
          <div className="profile-item">
            <strong>Phone Extension:</strong>
            <span className="read-only">{profile?.Phone_Extension}</span>
            <span className="field-note">(Read-only)</span>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ResearcherProfile;