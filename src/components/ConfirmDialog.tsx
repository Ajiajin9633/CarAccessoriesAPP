import React from 'react';

interface ConfirmDialogProps {
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** In-app replacement for window.confirm(): says what will happen and names the action on the button. */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) => (
  <div className="modal-overlay" onClick={onCancel}>
    <div
      className="modal-content-card"
      style={{ maxWidth: 420, background: '#ffffff' }}
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-header">
        <h3>{title}</h3>
      </div>
      <div
        className="modal-body"
        style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.5 }}
      >
        {message}
      </div>
      <div className="modal-footer">
        <button type="button" className="secondary-btn" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className="primary-action-btn"
          style={danger ? { background: '#dc2626' } : undefined}
          onClick={onConfirm}
          autoFocus
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
);
