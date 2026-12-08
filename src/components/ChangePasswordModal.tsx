import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff } from 'lucide-react';
import { authApi } from '../services/api';

interface ChangePasswordModalProps {
  /** Forced = first sign-in / after a reset: no Cancel, only Log out. */
  forced?: boolean;
  userName?: string;
  onDone: () => void;
  onCancel?: () => void;
  onLogout?: () => void;
}

const MIN_LENGTH = 6;

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  forced = false,
  userName,
  onDone,
  onCancel,
  onLogout,
}) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const problem =
    next.length > 0 && next.length < MIN_LENGTH
      ? `Use at least ${MIN_LENGTH} characters (a 6-digit PIN is fine).`
      : userName &&
          next.trim().toLowerCase() === userName.trim().toLowerCase()
        ? "Don't use your name. Others could guess it."
        : confirm.length > 0 && confirm !== next
          ? "The two new passwords don't match."
          : null;

  const canSave =
    current.length > 0 &&
    next.length >= MIN_LENGTH &&
    confirm === next &&
    !problem &&
    !saving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    try {
      setSaving(true);
      setError(null);
      await authApi.changePassword(current, next);
      onDone();
    } catch (err: any) {
      setError(err.message || 'Could not change the password.');
    } finally {
      setSaving(false);
    }
  };

  const inputType = show ? 'text' : 'password';

  return (
    <div className="modal-overlay">
      <div
        className="modal-content-card"
        style={{ maxWidth: 420, background: '#ffffff' }}
      >
        <div className="modal-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={18} color="#ef4444" />
            {forced ? 'Choose your own password' : 'Change password'}
          </h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {forced && (
              <p
                style={{
                  fontSize: '0.84rem',
                  color: '#334155',
                  marginBottom: 12,
                  lineHeight: 1.5,
                }}
              >
                You signed in with a temporary password. Choose a new one that
                only you know before you start.
              </p>
            )}

            {error && (
              <div
                style={{
                  background: '#fee2e2',
                  border: '1px solid #f87171',
                  color: '#b91c1c',
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontSize: '0.8rem',
                  marginBottom: 10,
                }}
              >
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">
                {forced ? 'Temporary password' : 'Current password'}
              </label>
              <input
                type={inputType}
                className="form-input"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                autoFocus
                autoComplete="current-password"
              />
            </div>

            <div className="form-group">
              <label className="form-label">New password</label>
              <input
                type={inputType}
                className="form-input"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
              />
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                At least {MIN_LENGTH} characters. A 6-digit PIN is fine.
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Type the new password again</label>
              <input
                type={inputType}
                className="form-input"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </div>

            <button
              type="button"
              onClick={() => setShow((s) => !s)}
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
              {show ? <EyeOff size={14} /> : <Eye size={14} />}
              {show ? 'Hide passwords' : 'Show passwords'}
            </button>

            {problem && (
              <div
                style={{ color: '#b91c1c', fontSize: '0.78rem', marginTop: 8 }}
              >
                {problem}
              </div>
            )}
          </div>

          <div className="modal-footer">
            {forced ? (
              <button type="button" className="secondary-btn" onClick={onLogout}>
                Log out
              </button>
            ) : (
              <button type="button" className="secondary-btn" onClick={onCancel}>
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="primary-action-btn"
              disabled={!canSave}
            >
              {saving ? 'Saving...' : 'Save new password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
