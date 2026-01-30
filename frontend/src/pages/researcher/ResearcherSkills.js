import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { researcherAPI } from '../../utils/api';
import { FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';

const ResearcherSkills = () => {
  const [skills, setSkills] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [formData, setFormData] = useState({
    equipment_id: '',
    proficiency_level: 'Beginner',
    certified_date: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [skillsRes, equipmentRes] = await Promise.all([
        researcherAPI.getMySkills(),
        researcherAPI.getAllEquipment()
      ]);
      setSkills(skillsRes.data.data);
      setEquipment(equipmentRes.data.data);
    } catch (error) {
      alert('Error loading data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSkill) {
        await researcherAPI.updateSkill(editingSkill.Equipment_ID, formData);
        alert('Skill updated successfully');
      } else {
        await researcherAPI.addSkill(formData);
        alert('Skill added successfully');
      }
      setModalOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (equipmentId) => {
    if (!window.confirm('Remove this equipment skill?')) return;
    try {
      await researcherAPI.removeSkill(equipmentId);
      alert('Skill removed successfully');
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Delete failed');
    }
  };

  const handleEdit = (skill) => {
    setEditingSkill(skill);
    setFormData({
      equipment_id: skill.Equipment_ID,
      proficiency_level: skill.Proficiency_Level,
      certified_date: skill.Certified_Date ? skill.Certified_Date.split('T')[0] : ''
    });
    setModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      equipment_id: '',
      proficiency_level: 'Beginner',
      certified_date: ''
    });
    setEditingSkill(null);
  };

  const getProficiencyColor = (level) => {
    switch (level) {
      case 'Expert': return 'badge-purple';
      case 'Advanced': return 'badge-blue';
      case 'Intermediate': return 'badge-green';
      case 'Beginner': return 'badge-orange';
      default: return 'badge-gray';
    }
  };

  const columns = [
    { header: 'Equipment Name', accessor: 'Equipment_Name' },
    { 
      header: 'Primary Calibration', 
      render: (row) => row.Primary_Calibration || 'N/A'
    },
    { 
      header: 'Proficiency Level', 
      render: (row) => (
        <span className={`badge ${getProficiencyColor(row.Proficiency_Level)}`}>
          {row.Proficiency_Level}
        </span>
      )
    },
    { 
      header: 'Certified Date', 
      render: (row) => row.Certified_Date 
        ? new Date(row.Certified_Date).toLocaleDateString() 
        : 'Not Certified'
    }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard-content">
      <Card 
        title="My Equipment Skills"
        actions={
          <Button onClick={() => { resetForm(); setModalOpen(true); }}>
            <FiPlus /> Add Skill
          </Button>
        }
      >
        <Table 
          columns={columns}
          data={skills}
          actions={(row) => (
            <>
              <Button 
                size="small" 
                variant="secondary" 
                onClick={() => handleEdit(row)}
              >
                <FiEdit /> Edit
              </Button>
              <Button 
                size="small" 
                variant="danger" 
                onClick={() => handleDelete(row.Equipment_ID)}
              >
                <FiTrash2 /> Remove
              </Button>
            </>
          )}
        />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingSkill ? 'Edit Equipment Skill' : 'Add Equipment Skill'}
      >
        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label>Equipment *</label>
            <select
              value={formData.equipment_id}
              onChange={(e) => setFormData({...formData, equipment_id: e.target.value})}
              required
              disabled={!!editingSkill}
              className="form-input"
            >
              <option value="">Select Equipment</option>
              {equipment
                .filter(eq => !skills.find(s => s.Equipment_ID === eq.Equipment_ID) || editingSkill)
                .map((eq) => (
                  <option key={eq.Equipment_ID} value={eq.Equipment_ID}>
                    {eq.Equipment_Name}
                  </option>
                ))
              }
            </select>
            {editingSkill && (
              <small className="field-note">Equipment cannot be changed. Remove and add new skill instead.</small>
            )}
          </div>

          <div className="form-group">
            <label>Proficiency Level *</label>
            <select
              value={formData.proficiency_level}
              onChange={(e) => setFormData({...formData, proficiency_level: e.target.value})}
              required
              className="form-input"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Expert">Expert</option>
            </select>
          </div>

          <div className="form-group">
            <label>Certified Date</label>
            <input
              type="date"
              value={formData.certified_date}
              onChange={(e) => setFormData({...formData, certified_date: e.target.value})}
              className="form-input"
            />
          </div>

          <div className="form-actions">
            <Button type="submit" variant="primary">
              {editingSkill ? 'Update' : 'Add'} Skill
            </Button>
            <Button 
              type="button" 
              variant="secondary" 
              onClick={() => { setModalOpen(false); resetForm(); }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ResearcherSkills;