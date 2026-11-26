import React, { useState } from 'react';
import { Lock, Phone, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { authApi } from '../services/api';
import { UserSession } from '../types';

interface LoginModalProps {
  onLoginSuccess: (session: UserSession) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phoneNumber || !password) {
      setError('Please enter both phone number and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.login(phoneNumber.trim(), password.trim());
      if (res.success && res.token) {
        localStorage.setItem('autogear_token', res.token);
        const session: UserSession = {
          token: res.token,
          fullName: res.fullName,
          phoneNumber: res.phoneNumber,
          role: res.role,
        };
        onLoginSuccess(session);
      } else {
        setError(res.message || 'Login failed.');
      }
    } catch (err: any) {
      setError(
        err.message ||
          'Unable to connect to CarAccessoriesAPI backend on port 5097.',
      );
    } finally {
      setLoading(false);
    }
  };

  // Quick helper to fill test accounts (Phone = Username, Name = Password as required)
  const setQuickCreds = (phone: string, pass: string) => {
    setPhoneNumber(phone);
    setPassword(pass);
    setError(null);
  };

  return (
    <div className="modal-overlay">
      <div
        className="modal-content-card"
        style={{ maxWidth: 440, background: '#ffffff' }}
      >
        <div
          style={{
            padding: '30px 28px',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          {/* Header */}
          <div
            style={{
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 18px rgba(239, 68, 68, 0.3)',
              }}
            >
              <svg width="28" height="22" viewBox="0 0 44 32" fill="none">
                <path
                  d="M4 24 C8 24 12 18 18 14 L26 8 C30 5 36 6 40 10 L42 16"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle cx="14" cy="24" r="3.5" fill="#ffffff" />
                <circle cx="34" cy="24" r="3.5" fill="#ffffff" />
              </svg>
            </div>
            <div>
              <h2
                style={{
                  fontSize: '1.4rem',
                  fontWeight: 800,
                  color: '#0f172a',
                }}
              >
                Auto<span style={{ color: '#ef4444' }}>Gear</span> Login
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 3 }}>
                Luxury Automotive POS &amp; Masters System
              </p>
            </div>
          </div>

          {error && (
            <div
              style={{
                background: '#fee2e2',
                border: '1px solid #f87171',
                color: '#b91c1c',
                padding: '9px 12px',
                borderRadius: 8,
                fontSize: '0.8rem',
              }}
            >
              {error}
            </div>
          )}

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div className="form-group">
              <label
                className="form-label"
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Phone size={13} color="#ef4444" />
                <span>Phone Number (Username)</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 9876543210"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                autoFocus
              />
            </div>

            <div className="form-group">
              <label
                className="form-label"
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Lock size={13} color="#ef4444" />
                <span>Password (Staff Name)</span>
              </label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter staff name (e.g. Ajin / Ramesh / Kiran)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="primary-action-btn"
              disabled={loading}
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '11px',
                fontSize: '0.92rem',
                marginTop: 6,
              }}
            >
              {loading ? 'Authenticating...' : 'Sign In to AutoGear'}
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Role Helper Demo Cards */}
          <div
            style={{
              padding: '12px 14px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div
              style={{
                fontSize: '0.7rem',
                textTransform: 'uppercase',
                color: '#64748b',
                fontWeight: 700,
                letterSpacing: '0.04em',
              }}
            >
              Quick Demo Accounts (Phone / Password):
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setQuickCreds('9876543210', 'Ajin')}
                className="cat-pill"
                style={{
                  fontSize: '0.72rem',
                  padding: '5px 10px',
                  background: '#ffffff',
                }}
              >
                <ShieldCheck size={13} color="#ef4444" />
                <span>Admin (Ajin)</span>
              </button>
              <button
                type="button"
                onClick={() => setQuickCreds('9876543211', 'Ramesh')}
                className="cat-pill"
                style={{
                  fontSize: '0.72rem',
                  padding: '5px 10px',
                  background: '#ffffff',
                }}
              >
                <UserCheck size={13} color="#d97706" />
                <span>Manager (Ramesh)</span>
              </button>
              <button
                type="button"
                onClick={() => setQuickCreds('9876543212', 'Kiran')}
                className="cat-pill"
                style={{
                  fontSize: '0.72rem',
                  padding: '5px 10px',
                  background: '#ffffff',
                }}
              >
                <UserCheck size={13} color="#2563eb" />
                <span>Staff POS (Kiran)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
