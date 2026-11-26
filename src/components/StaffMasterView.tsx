import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  Shield,
  CheckCircle,
  XCircle,
  Phone,
  UserCheck,
  KeyRound,
} from 'lucide-react';
import { StaffUser, Role } from '../types';
import { authApi } from '../services/api';

export const StaffMasterView: React.FC = () => {
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState<Role>('Staff');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const data = await authApi.getStaff();
      setStaffList(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !phoneNumber.trim()) {
      setErrorMsg('Please enter both Staff Name and Phone Number.');
      return;
    }

    try {
      setSaving(true);
      const res = await authApi.createStaff({
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        role,
      });

      if (res.success) {
        setShowModal(false);
        setName('');
        setPhoneNumber('');
        setRole('Staff');
        loadStaff();
        alert(
          `Staff "${name}" created successfully!\n• Login Username: ${phoneNumber}\n• Password: ${name}\n• Assigned Role: ${role}`,
        );
      } else {
        setErrorMsg(res.message);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error creating staff.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      await authApi.toggleStatus(id);
      loadStaff();
    } catch (err: any) {
      alert(err.message || 'Error updating staff status');
    }
  };

  const totalAdmins = staffList.filter((s) => s.role === 'Admin').length;
  const totalManagers = staffList.filter((s) => s.role === 'Manager').length;
  const totalStaff = staffList.filter((s) => s.role === 'Staff').length;

  return (
    <div className="master-page-container">
      {/* Header */}
      <div className="master-header">
        <div className="master-title-group">
          <h2>Staff &amp; Role Master</h2>
          <p>
            Create and manage staff accounts using ASP.NET Core Identity.
            Username is the Phone Number and Password is the Staff Name.
          </p>
        </div>
        <button
          type="button"
          className="primary-action-btn"
          onClick={() => setShowModal(true)}
        >
          <UserPlus size={16} />
          <span>Create New Staff</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-title">Total Staff Registered</span>
          <span className="kpi-value">{staffList.length}</span>
          <span className="kpi-sub">Across All Stores</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title">POS Staff (Cashiers)</span>
          <span className="kpi-value" style={{ color: '#2563eb' }}>
            {totalStaff} Members
          </span>
          <span className="kpi-sub">Billing &amp; Customer Invoices</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title">Store Managers</span>
          <span className="kpi-value" style={{ color: '#d97706' }}>
            {totalManagers} Members
          </span>
          <span className="kpi-sub">Rates &amp; Inventory Masters</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title">System Administrators</span>
          <span className="kpi-value" style={{ color: '#ef4444' }}>
            {totalAdmins} Members
          </span>
          <span className="kpi-sub">Full System &amp; Audit Access</span>
        </div>
      </div>

      {/* Identity Info Banner */}
      <div
        style={{
          background: 'rgba(239, 68, 68, 0.06)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          borderRadius: 12,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <KeyRound size={22} color="#ef4444" />
        <div style={{ fontSize: '0.8rem', color: '#334155', lineHeight: 1.4 }}>
          <strong>Configured Rule:</strong> When creating a staff member, enter
          their <strong>Phone Number</strong> and <strong>Name</strong>. The
          user will log in with their Phone Number as username and their Name as
          password, with automatic role-based view redirection.
        </div>
      </div>

      {/* Staff Table */}
      <div className="data-table-card">
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Staff Name</th>
                <th>Phone Number (Username)</th>
                <th>Password (Name)</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created At</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: 'center',
                      padding: 30,
                      color: '#94a3b8',
                    }}
                  >
                    Loading staff members...
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: 'center',
                      padding: 30,
                      color: '#94a3b8',
                    }}
                  >
                    No staff found.
                  </td>
                </tr>
              ) : (
                staffList.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 800, color: '#0f172a' }}>
                      {s.fullName}
                    </td>
                    <td
                      style={{
                        fontFamily: 'JetBrains Mono',
                        fontWeight: 700,
                        color: '#2563eb',
                      }}
                    >
                      {s.phoneNumber}
                    </td>
                    <td style={{ fontFamily: 'monospace', color: '#64748b' }}>
                      {s.fullName}
                    </td>
                    <td>
                      <span className={`role-tag ${s.role}`}>{s.role}</span>
                    </td>
                    <td>
                      {s.isActive ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            color: '#16a34a',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                          }}
                        >
                          <CheckCircle size={13} /> Active
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            color: '#ef4444',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                          }}
                        >
                          <XCircle size={13} /> Inactive
                        </span>
                      )}
                    </td>
                    <td style={{ color: '#64748b', fontSize: '0.76rem' }}>
                      {new Date(s.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="secondary-btn"
                        style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                        onClick={() => handleToggleStatus(s.id)}
                      >
                        {s.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Staff Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content-card">
            <div className="modal-header">
              <h3>Create Staff Member (Identity)</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateStaff}>
              <div className="modal-body">
                {errorMsg && (
                  <div
                    style={{
                      background: '#fee2e2',
                      border: '1px solid #f87171',
                      color: '#b91c1c',
                      padding: '8px 12px',
                      borderRadius: 8,
                      fontSize: '0.8rem',
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                <div className="form-group">
                  <label
                    className="form-label"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <UserCheck size={13} color="#ef4444" />
                    <span>Staff Full Name (Password)</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Suresh Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                    Note: This name will automatically become their login
                    password.
                  </span>
                </div>

                <div className="form-group">
                  <label
                    className="form-label"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Phone size={13} color="#ef4444" />
                    <span>Phone Number (Login Username)</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 9876543220"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label
                    className="form-label"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Shield size={13} color="#ef4444" />
                    <span>Role Assignment</span>
                  </label>
                  <select
                    className="form-select"
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                  >
                    <option value="Staff">
                      Staff (POS Billing &amp; Invoices Only)
                    </option>
                    <option value="Manager">
                      Manager (Product Masters, Car Wash Masters, Inventory)
                    </option>
                    <option value="Admin">
                      Admin (Full Masters, Staff Creation, Reports &amp;
                      Analytics)
                    </option>
                  </select>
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
                  {saving ? 'Creating Staff...' : 'Create Staff User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
