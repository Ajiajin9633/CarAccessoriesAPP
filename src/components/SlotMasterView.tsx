import React, { useState, useEffect } from 'react';
import {
  Plus,
  Clock,
  Calendar,
  Car,
  CheckCircle2,
  Edit2,
  Trash2,
  RefreshCw,
  X,
  Layers,
} from 'lucide-react';
import { ServiceSlot, SlotAvailability, ServiceSlotBooking } from '../types';
import { serviceSlotsApi } from '../services/api';

export const SlotMasterView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'slots' | 'bookings'>('slots');
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );

  const [slots, setSlots] = useState<SlotAvailability[]>([]);
  const [bookings, setBookings] = useState<ServiceSlotBooking[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ServiceSlot | null>(null);

  // Form State
  const [slotName, setSlotName] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [capacity, setCapacity] = useState<number>(3);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [avail, bookList] = await Promise.all([
        serviceSlotsApi.getAvailability(selectedDate),
        serviceSlotsApi.getBookings(selectedDate),
      ]);
      setSlots(avail);
      setBookings(bookList);
    } catch (err: any) {
      console.error('Error loading slot data:', err);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingSlot(null);
    setSlotName('Morning Slot (09:00 - 10:00)');
    setStartTime('09:00');
    setEndTime('10:00');
    setCapacity(3);
    setIsActive(true);
    setShowModal(true);
  };

  const openEditModal = (s: SlotAvailability) => {
    setEditingSlot({
      id: s.id,
      slotName: s.slotName,
      startTime: s.startTime,
      endTime: s.endTime,
      capacity: s.capacity,
      isActive: s.isActive,
      createdAt: '',
    });
    setSlotName(s.slotName);
    setStartTime(s.startTime);
    setEndTime(s.endTime);
    setCapacity(s.capacity);
    setIsActive(s.isActive);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotName || !startTime || !endTime || capacity <= 0) {
      alert(
        'Please fill all fields and provide valid capacity (minimum 1 bay).',
      );
      return;
    }

    try {
      setSaving(true);
      if (editingSlot) {
        await serviceSlotsApi.update(editingSlot.id, {
          slotName,
          startTime,
          endTime,
          capacity,
          isActive,
        });
      } else {
        await serviceSlotsApi.create({
          slotName,
          startTime,
          endTime,
          capacity,
          isActive,
        });
      }

      setShowModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error saving slot');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete or deactivate this slot?')) {
      try {
        await serviceSlotsApi.delete(id);
        loadData();
      } catch (err: any) {
        alert(err.message || 'Error deleting slot');
      }
    }
  };

  const handleStatusChange = async (bookingId: number, newStatus: string) => {
    try {
      await serviceSlotsApi.updateBookingStatus(bookingId, newStatus);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error updating booking status');
    }
  };

  // KPI Calculations
  const totalSlotsCount = slots.length;
  const totalDailyCapacity = slots.reduce((sum, s) => sum + s.capacity, 0);
  const totalBookedToday = slots.reduce((sum, s) => sum + s.bookedCount, 0);
  const totalAvailableToday = Math.max(
    0,
    totalDailyCapacity - totalBookedToday,
  );

  return (
    <div className="master-page-container">
      {/* Header */}
      <div className="master-header">
        <div className="master-title-group">
          <h2>Car Wash Slots &amp; Bay Capacity Master</h2>
          <p>
            Configure operational wash bays, define time slot limits, monitor
            live capacity utilization, and manage customer bookings.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              padding: '6px 12px',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            <Calendar size={14} style={{ color: '#2563eb' }} />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: '0.82rem',
                cursor: 'pointer',
                color: '#0f172a',
                fontWeight: 700,
              }}
            />
          </div>

          <button
            type="button"
            className="secondary-btn"
            onClick={loadData}
            title="Refresh Slots & Schedule"
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="primary-action-btn"
            onClick={openAddModal}
          >
            <Plus size={16} />
            <span>Add Slot</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Ribbon */}
      <div
        className="kpi-grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 12,
        }}
      >
        <div className="kpi-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="kpi-title">Active Time Slots</span>
            <Clock size={16} style={{ color: '#2563eb' }} />
          </div>
          <span className="kpi-value">{totalSlotsCount}</span>
          <span className="kpi-sub">Configured Service Intervals</span>
        </div>

        <div className="kpi-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="kpi-title">Total Bay Capacity</span>
            <Layers size={16} style={{ color: '#0f172a' }} />
          </div>
          <span className="kpi-value">{totalDailyCapacity} Bays</span>
          <span className="kpi-sub">Maximum Daily Throughput</span>
        </div>

        <div className="kpi-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="kpi-title">Booked for Date</span>
            <Car size={16} style={{ color: '#ea580c' }} />
          </div>
          <span className="kpi-value" style={{ color: '#ea580c' }}>
            {totalBookedToday} Cars
          </span>
          <span className="kpi-sub">
            {totalDailyCapacity > 0
              ? `${Math.round((totalBookedToday / totalDailyCapacity) * 100)}% Capacity Utilized`
              : '0% Utilized'}
          </span>
        </div>

        <div className="kpi-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="kpi-title">Available Bays</span>
            <CheckCircle2 size={16} style={{ color: '#16a34a' }} />
          </div>
          <span className="kpi-value" style={{ color: '#16a34a' }}>
            {totalAvailableToday} Bays
          </span>
          <span className="kpi-sub">Open for Scheduling</span>
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: 10,
        }}
      >
        <button
          type="button"
          className={`cat-pill ${activeTab === 'slots' ? 'active' : ''}`}
          style={{ padding: '8px 18px', fontSize: '0.84rem', fontWeight: 700 }}
          onClick={() => setActiveTab('slots')}
        >
          <Clock size={14} />
          <span>Service Slots &amp; Capacity Setup ({slots.length})</span>
        </button>
        <button
          type="button"
          className={`cat-pill ${activeTab === 'bookings' ? 'active' : ''}`}
          style={{ padding: '8px 18px', fontSize: '0.84rem', fontWeight: 700 }}
          onClick={() => setActiveTab('bookings')}
        >
          <Calendar size={14} />
          <span>Scheduled Bookings &amp; Bay Queue ({bookings.length})</span>
        </button>
      </div>

      {/* TAB 1: SLOTS & CAPACITY MASTER */}
      {activeTab === 'slots' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
              Loading slots and availability metrics...
            </div>
          ) : slots.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
              No service slots configured yet. Click "+ Add Slot" to set up your
              first car wash time slot and bay capacity.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 14,
              }}
            >
              {slots.map((s) => {
                const pct =
                  s.capacity > 0
                    ? Math.min(
                        100,
                        Math.round((s.bookedCount / s.capacity) * 100),
                      )
                    : 0;
                const isFull = s.availableCount <= 0;

                return (
                  <div
                    key={s.id}
                    className="data-table-card"
                    style={{
                      padding: 18,
                      background: '#ffffff',
                      border: isFull
                        ? '1px solid #fecaca'
                        : '1px solid #e2e8f0',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    <div>
                      {/* Top Row: Slot Name & Status */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 8,
                        }}
                      >
                        <span
                          style={{
                            fontWeight: 800,
                            color: '#0f172a',
                            fontSize: '0.98rem',
                          }}
                        >
                          {s.slotName}
                        </span>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 9999,
                            background: s.isActive ? '#dcfce7' : '#f1f5f9',
                            color: s.isActive ? '#15803d' : '#64748b',
                          }}
                        >
                          {s.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      {/* Time Range Badge */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: '0.8rem',
                          color: '#64748b',
                          marginBottom: 12,
                        }}
                      >
                        <Clock size={13} style={{ color: '#2563eb' }} />
                        <span>
                          {s.startTime} - {s.endTime}
                        </span>
                      </div>

                      {/* Capacity & Availability Box */}
                      <div
                        style={{
                          background: isFull ? '#fff1f2' : '#f8fafc',
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: isFull
                            ? '1px solid #ffe4e6'
                            : '1px solid #f1f5f9',
                          marginBottom: 12,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            marginBottom: 6,
                          }}
                        >
                          <span style={{ color: '#475569' }}>
                            Bay Capacity: <strong>{s.capacity} Cars</strong>
                          </span>
                          <span
                            style={{
                              color: isFull
                                ? '#dc2626'
                                : s.availableCount === 1
                                  ? '#ea580c'
                                  : '#16a34a',
                            }}
                          >
                            {isFull
                              ? 'FULL (0 Available)'
                              : `${s.availableCount} of ${s.capacity} Bays Available`}
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div
                          style={{
                            height: 6,
                            background: '#e2e8f0',
                            borderRadius: 9999,
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${pct}%`,
                              background: isFull
                                ? '#ef4444'
                                : pct > 60
                                  ? '#f59e0b'
                                  : '#22c55e',
                              transition: 'width 0.3s ease',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: 8,
                        borderTop: '1px solid #f1f5f9',
                        paddingTop: 10,
                      }}
                    >
                      <button
                        type="button"
                        className="cat-pill"
                        style={{
                          padding: '4px 10px',
                          fontSize: '0.74rem',
                          background: '#f8fafc',
                        }}
                        onClick={() => openEditModal(s)}
                      >
                        <Edit2 size={12} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="cat-pill"
                        style={{
                          padding: '4px 10px',
                          fontSize: '0.74rem',
                          color: '#dc2626',
                          background: '#fff1f2',
                        }}
                        onClick={() => handleDelete(s.id)}
                      >
                        <Trash2 size={12} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SCHEDULED BOOKINGS QUEUE */}
      {activeTab === 'bookings' && (
        <div
          className="data-table-card"
          style={{
            flex: 1,
            minHeight: 480,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div className="table-responsive" style={{ flex: 1 }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Time Slot</th>
                  <th>Customer &amp; Phone</th>
                  <th>Vehicle No</th>
                  <th>Wash Service</th>
                  <th>Bill #</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: 'center',
                        padding: 30,
                        color: '#94a3b8',
                      }}
                    >
                      No wash services scheduled for {selectedDate}.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700, color: '#0f172a' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <Clock size={13} style={{ color: '#2563eb' }} />
                          <span>{b.slotName}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {b.customerName}
                        </div>
                        <div
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '0.72rem',
                            color: '#64748b',
                          }}
                        >
                          {b.customerPhone}
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                        {b.vehicleNumber || '-'}
                      </td>
                      <td style={{ color: '#475569', fontSize: '0.8rem' }}>
                        {b.serviceName}
                      </td>
                      <td
                        style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          color: '#2563eb',
                        }}
                      >
                        {b.billNumber || '-'}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            background:
                              b.status === 'Completed'
                                ? '#dcfce7'
                                : b.status === 'InProgress'
                                  ? '#dbeafe'
                                  : b.status === 'Cancelled'
                                    ? '#fee2e2'
                                    : '#fef3c7',
                            color:
                              b.status === 'Completed'
                                ? '#15803d'
                                : b.status === 'InProgress'
                                  ? '#1d4ed8'
                                  : b.status === 'Cancelled'
                                    ? '#b91c1c'
                                    : '#b45309',
                          }}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <select
                          value={b.status}
                          onChange={(e) =>
                            handleStatusChange(b.id, e.target.value)
                          }
                          style={{
                            fontSize: '0.72rem',
                            padding: '3px 6px',
                            borderRadius: 4,
                            border: '1px solid #cbd5e1',
                            outline: 'none',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <option value="Booked">Booked</option>
                          <option value="InProgress">In Progress</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Slot Modal */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h3>
                {editingSlot ? 'Edit Service Slot' : 'Add New Service Slot'}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Slot Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 09:00 AM - 10:00 AM"
                  value={slotName}
                  onChange={(e) => setSlotName(e.target.value)}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                }}
              >
                <div className="form-group">
                  <label>Start Time (24h)</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>End Time (24h)</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Max Bay Capacity (Simultaneous Vehicles)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={capacity}
                  onChange={(e) =>
                    setCapacity(parseInt(e.target.value, 10) || 1)
                  }
                />
                <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                  Maximum vehicles that can be booked simultaneously in this
                  slot interval.
                </span>
              </div>

              <div
                className="form-group"
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <input
                  type="checkbox"
                  id="slotIsActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <label
                  htmlFor="slotIsActive"
                  style={{ margin: 0, cursor: 'pointer' }}
                >
                  Slot is active and available for customer scheduling
                </label>
              </div>

              <div className="modal-actions" style={{ marginTop: 20 }}>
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
                  {saving
                    ? 'Saving...'
                    : editingSlot
                      ? 'Update Slot'
                      : 'Create Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
