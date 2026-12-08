import React, { useState } from 'react';
import { Lock, Phone, ArrowRight, Server } from 'lucide-react';
import { authApi, ApiError, getApiHost } from '../services/api';
import { UserSession } from '../types';
import { ServerAddressForm } from './SettingsView';

interface LoginModalProps {
  onLoginSuccess: (session: UserSession) => void;
  /** e.g. "Your sign-in has expired" */
  notice?: string | null;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  onLoginSuccess,
  notice,
}) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showServer, setShowServer] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phoneNumber || !password) {
      setError('Enter your phone number and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.login(phoneNumber.trim(), password);
      if (res.success && res.token) {
        localStorage.setItem('autogear_token', res.token);
        const session: UserSession = {
          token: res.token,
          fullName: res.fullName,
          phoneNumber: res.phoneNumber,
          role: res.role,
          mustChangePassword: res.mustChangePassword === true,
        };
        onLoginSuccess(session);
      } else {
        setError(res.message || 'Login failed.');
      }
    } catch (err: any) {
      if (err instanceof ApiError && err.isNetworkError) {
        setError(
          `Can't reach the shop server at ${getApiHost()}. Check that the server PC is on, or change the server address below.`,
        );
        setShowServer(true);
      } else {
        setError(err.message || 'Sign-in failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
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
                Sign in to your shop
              </p>
            </div>
          </div>

          {notice && !error && (
            <div
              style={{
                background: '#fffbeb',
                border: '1px solid #fcd34d',
                color: '#92400e',
                padding: '9px 12px',
                borderRadius: 8,
                fontSize: '0.8rem',
              }}
            >
              {notice}
            </div>
          )}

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
                <span>Phone number</span>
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
                <span>Password</span>
              </label>
              <input
                type="password"
                className="form-input"
                placeholder="Your password"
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
              {loading ? 'Signing in...' : 'Sign in'}
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Server address (needed when this PC is not the server) */}
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
            <button
              type="button"
              onClick={() => setShowServer((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'none',
                border: 'none',
                color: '#475569',
                fontSize: '0.78rem',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <Server size={13} />
              {showServer ? 'Hide server settings' : 'Server settings'}
            </button>
            {showServer && (
              <div style={{ marginTop: 10 }}>
                <ServerAddressForm onSaved={() => setError(null)} />
              </div>
            )}
          </div>

          <p style={{ fontSize: '0.74rem', color: '#64748b', margin: 0 }}>
            Forgot your password? Ask the shop owner (Admin) to set a temporary
            one for you in Staff.
          </p>
        </div>
      </div>
    </div>
  );
};
