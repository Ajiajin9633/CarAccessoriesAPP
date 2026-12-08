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
  const [tempPassword, setTempPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // Shown after creating / resetting so the admin can tell the person how to sign in
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  // Reset password
  const [resetFor, setResetFor] = useState<StaffUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);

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
      setErrorMsg('Enter the staff name and phone number.');
      return;
    }
    if (tempPassword.length < 6) {
      setErrorMsg('The temporary password needs at least 6 characters.');
      return;
    }

    try {
      setSaving(true);
      const res = await authApi.createStaff({
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        role,
        password: tempPassword,
      });

      if (res.success) {
        setShowModal(false);
        setSuccessMsg(
          `${name.trim()} (${role}) can now sign in with phone number ${phoneNumber.trim()} and the temporary password you set. They will be asked to choose their own password.`,
        );
        setName('');
        setPhoneNumber('');
        setRole('Staff');
        setTempPassword('');
        loadStaff();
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
      setPageError(null);
      await authApi.toggleStatus(id);
      loadStaff();
    } catch (err: any) {
      setPageError(err.message || 'Could not change this account.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetFor) return;
    if (resetPassword.length < 6) {
      setResetError('Use at least 6 characters.');
      return;
    }
    try {
      setSaving(true);
      setResetError(null);
      const res = await authApi.resetPassword(resetFor.id, resetPassword);
      setSuccessMsg(res.message);
      setResetFor(null);
      setResetPassword('');
    } catch (err: any) {
      setResetError(err.message || 'Could not reset the password.');
    } finally {
      setSaving(false);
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
            Add people who use the app, choose what they can see, and reset a
            forgotten password.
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
          <strong>How sign-in works:</strong> each person signs in with their{' '}
          <strong>phone number</strong> and a password. When you add someone or
          reset their password, you set a <strong>temporary password</strong>{' '}
          and tell them. The app asks them to choose their own the first time
          they sign in.
        </div>
      </div>

      {successMsg && (
        <div
          style={{
            background: '#f0fdf4',
            border: '1px solid #86efac',
            color: '#15803d',
            padding: '10px 14px',
            borderRadius: 10,
            fontSize: '0.82rem',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <span>{successMsg}</span>
          <button
            type="button"
            className="secondary-btn"
            style={{ padding: '2px 10px', fontSize: '0.75rem' }}
            onClick={() => setSuccessMsg(null)}
          >
            OK
          </button>
        </div>
      )}
      {pageError && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fca5a5',
            color: '#b91c1c',
            padding: '10px 14px',
            borderRadius: 10,
            fontSize: '0.82rem',
          }}
        >
          {pageError}
        </div>
      )}

      {/* Staff Table */}
      <div className="data-table-card">
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Staff Name</th>
                <th>Phone Number (Sign-in)</th>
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
                    colSpan={6}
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
                    colSpan={6}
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
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="secondary-btn"
                        style={{
                          padding: '4px 10px',
                          fontSize: '0.75rem',
                          marginRight: 6,
                        }}
                        onClick={() => {
                          setResetFor(s);
                          setResetPassword('');
                          setResetError(null);
                        }}
                      >
                        Reset password
                      </button>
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
              <h3>Add Staff Member</h3>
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
                    <span>Full name</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Suresh Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label
                    className="form-label"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Phone size={13} color="#ef4444" />
                    <span>Phone number (used to sign in)</span>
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
                    <KeyRound size={13} color="#ef4444" />
                    <span>Temporary password</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="At least 6 characters"
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    autoComplete="off"
                    required
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                    Tell them this password. They will choose their own the
                    first time they sign in.
                  </span>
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
                  {saving ? 'Adding...' : 'Add staff member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetFor && (
        <div className="modal-overlay">
          <div className="modal-content-card" style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h3>Reset password for {resetFor.fullName}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setResetFor(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleResetPassword}>
              <div className="modal-body">
                {resetError && (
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
                    {resetError}
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">New temporary password</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="At least 6 characters"
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    autoComplete="off"
                    autoFocus
                  />
                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                    Tell {resetFor.fullName} this password. They will choose a
                    new one when they sign in.
                  </span>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setResetFor(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-action-btn"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Set temporary password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
