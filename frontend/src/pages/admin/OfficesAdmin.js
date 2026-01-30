
import React, { useState, useEffect } from 'react';
import Card from '../../components/Card';
import Table from '../../components/Table';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { adminAPI } from '../../utils/api';
import { FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';

const OfficesAdmin = () => {
  const [offices, setOffices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    address: '',
    phone_extension: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await adminAPI.getOffices();
      setOffices(response.data.data);
    } catch (error) {
      alert('Error loading offices');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await adminAPI.updateOffice(editingItem.Office_Number, formData);
        alert('Office updated successfully');
      } else {
        await adminAPI.createOffice(formData);
        alert('Office created successfully');
      }
      setModalOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure? This will fail if researchers are assigned.')) return;
    try {
      await adminAPI.deleteOffice(id);
      alert('Office deleted successfully');
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Delete failed');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      address: item.Address,
      phone_extension: item.Phone_Extension
    });
    setModalOpen(true);
  };

  const resetForm = () => {
    setFormData({ address: '', phone_extension: '' });
    setEditingItem(null);
  };

  const columns = [
    { header: 'Office Number', accessor: 'Office_Number' },
    { header: 'Address', accessor: 'Address' },
    { header: 'Phone Extension', accessor: 'Phone_Extension' }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="admin-content">
      <Card 
        title="Offices Management"
        actions={
          <Button onClick={() => { resetForm(); setModalOpen(true); }}>
            <FiPlus /> Add Office
          </Button>
        }
      >
        <Table 
          columns={columns}
          data={offices}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => handleEdit(row)}>
                <FiEdit /> Edit
              </Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.Office_Number)}>
                <FiTrash2 /> Delete
              </Button>
            </>
          )}
        />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Edit Office' : 'Add Office'}
      >
        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label>Address *</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({...formData, address: e.target.value})}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Phone Extension *</label>
            <input
              type="text"
              value={formData.phone_extension}
              onChange={(e) => setFormData({...formData, phone_extension: e.target.value})}
              required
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

export default OfficesAdmin;