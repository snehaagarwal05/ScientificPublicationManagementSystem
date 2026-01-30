
import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { adminAPI } from '../../utils/api';
import { FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';

const EquipmentAdmin = () => {
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    equipment_name: '',
    primary_calibration: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await adminAPI.getEquipment();
      setEquipment(response.data.data);
    } catch (error) {
      alert('Error loading equipment');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await adminAPI.updateEquipment(editingItem.Equipment_ID, formData);
        alert('Equipment updated successfully');
      } else {
        await adminAPI.createEquipment(formData);
        alert('Equipment created successfully');
      }
      setModalOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this equipment?')) return;
    try {
      await adminAPI.deleteEquipment(id);
      alert('Equipment deleted successfully');
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Delete failed');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      equipment_name: item.Equipment_Name,
      primary_calibration: item.Primary_Calibration || ''
    });
    setModalOpen(true);
  };

  const resetForm = () => {
    setFormData({ equipment_name: '', primary_calibration: '' });
    setEditingItem(null);
  };

  const columns = [
    { header: 'ID', accessor: 'Equipment_ID' },
    { header: 'Equipment Name', accessor: 'Equipment_Name' },
    { header: 'Primary Calibration', accessor: 'Primary_Calibration' }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="admin-content">
      <Card 
        title="Lab Equipment Management"
        actions={
          <Button onClick={() => { resetForm(); setModalOpen(true); }}>
            <FiPlus /> Add Equipment
          </Button>
        }
      >
        <Table 
          columns={columns}
          data={equipment}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => handleEdit(row)}>
                <FiEdit /> Edit
              </Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.Equipment_ID)}>
                <FiTrash2 /> Delete
              </Button>
            </>
          )}
        />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Edit Equipment' : 'Add Equipment'}
      >
        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label>Equipment Name *</label>
            <input
              type="text"
              value={formData.equipment_name}
              onChange={(e) => setFormData({...formData, equipment_name: e.target.value})}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Primary Calibration</label>
            <input
              type="text"
              value={formData.primary_calibration}
              onChange={(e) => setFormData({...formData, primary_calibration: e.target.value})}
              className="form-input"
            />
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

export default EquipmentAdmin;