import React, { useState, useEffect } from 'react';
import { Plus, Sparkles, Clock, Edit2, Trash2, Droplet } from 'lucide-react';
import { CarWashService } from '../types';
import { carWashApi } from '../services/api';
import { SlotMasterView } from './SlotMasterView';

export const CarWashMasterView: React.FC = () => {
  const [activeViewTab, setActiveViewTab] = useState<'services' | 'slots'>(
    'services',
  );
  const [services, setServices] = useState<CarWashService[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVehicle, setSelectedVehicle] = useState<string>('All');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<CarWashService | null>(
    null,
  );

  // Form
  const [name, setName] = useState('');
  const [vehicleType, setVehicleType] = useState<
    'Hatchback' | 'Sedan' | 'SUV/MUV' | 'Luxury'
  >('Hatchback');
  const [price, setPrice] = useState<number>(499);
  const [duration, setDuration] = useState<number>(45);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      setLoading(true);
      const data = await carWashApi.getAll();
      setServices(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingService(null);
    setName('');
    setVehicleType('Hatchback');
    setPrice(499);
    setDuration(45);
    setDescription('');
    setShowModal(true);
  };

  const openEditModal = (s: CarWashService) => {
    setEditingService(s);
    setName(s.name);
    setVehicleType(s.vehicleType);
    setPrice(s.price);
    setDuration(s.estimatedDurationMinutes);
    setDescription(s.description || '');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || price <= 0) {
      alert('Please enter service name and valid price.');
      return;
    }

    try {
      setSaving(true);
      if (editingService) {
        await carWashApi.update(editingService.id, {
          name,
          vehicleType,
          price,
          estimatedDurationMinutes: duration,
          description,
          isActive: true,
        });
      } else {
        await carWashApi.create({
          name,
          vehicleType,
          price,
          estimatedDurationMinutes: duration,
          description,
        });
      }

      setShowModal(false);
      loadServices();
    } catch (err: any) {
      alert(err.message || 'Error saving car wash service');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Delete this car wash service?')) {
      try {
        await carWashApi.delete(id);
        loadServices();
      } catch (err: any) {
        alert(err.message || 'Error deleting service');
      }
    }
  };

  const filtered = services.filter((s) => {
    if (selectedVehicle === 'All') return true;
    return s.vehicleType === selectedVehicle;
  });

  return (
    <div className="master-page-container">
      {/* View Switcher Tabs */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: 10,
          marginBottom: 14,
        }}
      >
        <button
          type="button"
          className={`cat-pill ${activeViewTab === 'services' ? 'active' : ''}`}
          style={{ padding: '8px 18px', fontSize: '0.84rem', fontWeight: 700 }}
          onClick={() => setActiveViewTab('services')}
        >
          <Droplet size={14} />
          <span>Wash &amp; Spa Services Catalog</span>
        </button>
        <button
          type="button"
          className={`cat-pill ${activeViewTab === 'slots' ? 'active' : ''}`}
          style={{ padding: '8px 18px', fontSize: '0.84rem', fontWeight: 700 }}
          onClick={() => setActiveViewTab('slots')}
        >
          <Clock size={14} />
          <span>Service Slots &amp; Bay Capacity Master</span>
        </button>
      </div>

      {activeViewTab === 'slots' ? (
        <SlotMasterView />
      ) : (
        <>
          {/* Header */}
          <div className="master-header">
            <div className="master-title-group">
              <h2>Car Wash &amp; Detailing Rate Master</h2>
              <p>
                Configure car wash packages and service rates based on Indian
                vehicle segments (Hatchback, Sedan, SUV/MUV, Luxury).
              </p>
            </div>
            <button
              type="button"
              className="primary-action-btn"
              onClick={openAddModal}
            >
              <Plus size={16} />
              <span>Add Wash Service Rate</span>
            </button>
          </div>

          {/* Vehicle Type Pills */}
          <div style={{ display: 'flex', gap: 10 }}>
            {['All', 'Hatchback', 'Sedan', 'SUV/MUV', 'Luxury'].map((v) => (
              <button
                key={v}
                type="button"
                className={`cat-pill ${selectedVehicle === v ? 'active' : ''}`}
                onClick={() => setSelectedVehicle(v)}
              >
                <Sparkles size={14} />
                <span>{v}</span>
              </button>
            ))}
          </div>

          {/* Service Grid Cards */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
              Loading car wash masters...
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 16,
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {filtered.map((s) => (
                <div
                  key={s.id}
                  className="product-card"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05)',
                    padding: '16px 18px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                    }}
                  >
                    <span
                      className="cat-pill"
                      style={{
                        background: '#eff6ff',
                        borderColor: '#bfdbfe',
                        color: '#2563eb',
                        padding: '3px 10px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                      }}
                    >
                      {s.vehicleType}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="secondary-btn"
                        style={{ padding: '5px 7px', fontSize: '0.72rem' }}
                        onClick={() => openEditModal(s)}
                        title="Edit Service"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        className="secondary-btn"
                        style={{
                          padding: '5px 7px',
                          fontSize: '0.72rem',
                          color: '#ef4444',
                        }}
                        onClick={() => handleDelete(s.id)}
                        title="Delete Service"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 800,
                      color: '#0f172a',
                      marginTop: 8,
                      letterSpacing: '-0.01em',
                    }}
                  >
                    {s.name}
                  </div>

                  <p
                    style={{
                      fontSize: '0.8rem',
                      color: '#64748b',
                      minHeight: 40,
                      lineHeight: 1.45,
                      marginTop: 4,
                    }}
                  >
                    {s.description || 'Complete car detailing service package.'}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '0.76rem',
                      color: '#059669',
                      fontWeight: 600,
                      margin: '8px 0',
                    }}
                  >
                    <Clock size={14} />
                    <span>
                      Approx. {s.estimatedDurationMinutes} mins duration
                    </span>
                  </div>

                  <div
                    className="product-card-footer"
                    style={{
                      borderTop: '1px solid #f1f5f9',
                      paddingTop: 12,
                      marginTop: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.76rem',
                        color: '#64748b',
                        fontWeight: 600,
                      }}
                    >
                      Service Rate:
                    </span>
                    <span
                      className="product-price"
                      style={{
                        color: '#0f172a',
                        fontFamily: 'JetBrains Mono',
                        fontWeight: 800,
                        fontSize: '1.05rem',
                      }}
                    >
                      ₹ {s.price.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Wash Service Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content-card">
            <div className="modal-header">
              <h3>
                {editingService
                  ? 'Edit Car Wash Master'
                  : 'Create Car Wash Rate Master'}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Service Package Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Foam Wash + Interior Deep Steam Extraction"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 12,
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">Vehicle Segment</label>
                    <select
                      className="form-select"
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value as any)}
                    >
                      <option value="Hatchback">
                        Hatchback (Swift, i10, Tiago)
                      </option>
                      <option value="Sedan">Sedan (City, Verna, Ciaz)</option>
                      <option value="SUV/MUV">
                        SUV / MUV (Creta, Thar, Innova)
                      </option>
                      <option value="Luxury">Luxury (BMW, Merc, Audi)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Service Rate (₹ INR)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={price}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Estimated Service Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    className="form-input"
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Detailed Inclusions &amp; Scope
                  </label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    placeholder="e.g. Snow foam cannon wash, underbody rust rinse, dashboard UV polish..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-action-btn"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Wash Master'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
