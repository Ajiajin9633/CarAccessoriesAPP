import React, { useEffect, useState } from 'react';
import { Server, Store, KeyRound, CheckCircle, AlertCircle } from 'lucide-react';
import {
  DEFAULT_API_HOST,
  getApiHost,
  setApiHost,
  settingsApi,
  testServerConnection,
} from '../services/api';
import { shopSettings } from '../services/shopSettings';
import { offlineSync } from '../services/offlineSync';
import { Role, ShopSettings } from '../types';

const okBox: React.CSSProperties = {
  background: '#f0fdf4',
  border: '1px solid #86efac',
  color: '#15803d',
  padding: '8px 12px',
  borderRadius: 8,
  fontSize: '0.8rem',
  display: 'flex',
  gap: 6,
  alignItems: 'center',
};
const errBox: React.CSSProperties = {
  ...okBox,
  background: '#fef2f2',
  border: '1px solid #fca5a5',
  color: '#b91c1c',
};
const card: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: 14,
  padding: 20,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
};
const cardTitle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: '1rem',
  fontWeight: 800,
  color: '#0f172a',
};
const hint: React.CSSProperties = { fontSize: '0.78rem', color: '#64748b' };

/** Server address for this computer. Used on the Settings screen and on the login screen. */
export const ServerAddressForm: React.FC<{ onSaved?: () => void }> = ({
  onSaved,
}) => {
  const [url, setUrl] = useState(getApiHost());
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const test = async () => {
    setBusy(true);
    setStatus(await testServerConnection(url));
    setBusy(false);
  };

  const save = async () => {
    setBusy(true);
    const result = await testServerConnection(url);
    setBusy(false);
    if (!result.ok) {
      setStatus({
        ok: false,
        message: `${result.message} Not saved.`,
      });
      return;
    }
    setApiHost(url);
    setUrl(getApiHost());
    setStatus({ ok: true, message: 'Saved. This computer now uses this server.' });
    offlineSync.checkConnectivity();
    onSaved?.();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="form-group" style={{ marginBottom: 0 }}>
        <label className="form-label">Shop server address</label>
        <input
          type="text"
          className="form-input"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setStatus(null);
          }}
          placeholder={DEFAULT_API_HOST}
        />
        <span style={hint}>
          Leave as <code>{DEFAULT_API_HOST}</code> if the server runs on this
          PC. On another counter, use the server PC's address, e.g.{' '}
          <code>http://192.168.1.20:5097</code>.
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="secondary-btn"
          onClick={test}
          disabled={busy}
        >
          {busy ? 'Checking...' : 'Test connection'}
        </button>
        <button
          type="button"
          className="primary-action-btn"
          onClick={save}
          disabled={busy}
        >
          Save
        </button>
      </div>
      {status && (
        <div style={status.ok ? okBox : errBox}>
          {status.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
          <span>{status.message}</span>
        </div>
      )}
    </div>
  );
};

interface SettingsViewProps {
  userRole: Role;
  onChangePassword: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  userRole,
  onChangePassword,
}) => {
  const isAdmin = userRole === 'Admin';
  const [form, setForm] = useState<ShopSettings>(shopSettings.get());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  useEffect(() => {
    shopSettings.refresh().then((s) => {
      setForm(s);
      setLoading(false);
    });
  }, []);

  const set = (field: keyof ShopSettings, value: string | number) => {
    setForm((f) => ({ ...f, [field]: value }));
    setStatus(null);
  };

  const saveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.shopName.trim()) {
      setStatus({ ok: false, message: 'Shop name is required.' });
      return;
    }
    try {
      setSaving(true);
      const saved = await settingsApi.update({
        shopName: form.shopName,
        tagline: form.tagline,
        address: form.address,
        phone: form.phone,
        email: form.email,
        gstin: form.gstin,
        defaultGstPercentage: Number(form.defaultGstPercentage) || 0,
        invoiceFooter: form.invoiceFooter,
      });
      shopSettings.set(saved);
      setForm(saved);
      setStatus({
        ok: true,
        message: 'Saved. New bills and invoices will use these details.',
      });
    } catch (err: any) {
      setStatus({ ok: false, message: err.message || 'Could not save.' });
    } finally {
      setSaving(false);
    }
  };

  const field = (
    label: string,
    key: keyof ShopSettings,
    opts: { placeholder?: string; type?: string; help?: string } = {},
  ) => (
    <div className="form-group" style={{ marginBottom: 0 }}>
      <label className="form-label">{label}</label>
      <input
        type={opts.type || 'text'}
        className="form-input"
        value={(form[key] as string | number | undefined) ?? ''}
        placeholder={opts.placeholder}
        onChange={(e) => set(key, e.target.value)}
        disabled={!isAdmin}
      />
      {opts.help && <span style={hint}>{opts.help}</span>}
    </div>
  );

  return (
    <div className="master-page-container">
      <div className="master-header">
        <div className="master-title-group">
          <h2>Settings</h2>
          <p>
            Shop details printed on invoices, and how this computer connects to
            the shop server.
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 2fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* Shop details */}
        <form style={card} onSubmit={saveShop}>
          <div style={cardTitle}>
            <Store size={18} color="#ef4444" /> Shop details
          </div>
          <span style={hint}>
            {isAdmin
              ? 'Printed at the top and bottom of every invoice.'
              : 'Only the owner (Admin) can change these.'}
          </span>

          {loading ? (
            <span style={hint}>Loading...</span>
          ) : (
            <>
              {field('Shop name', 'shopName', { placeholder: 'e.g. AutoGear' })}
              {field('Tagline', 'tagline', {
                placeholder: 'e.g. Car Accessories & Services',
              })}
              {field('Address', 'address', {
                placeholder: 'Street, City, PIN',
              })}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                }}
              >
                {field('Phone', 'phone')}
                {field('Email', 'email')}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                }}
              >
                {field('GSTIN', 'gstin', { placeholder: '15 characters' })}
                {field('Default GST %', 'defaultGstPercentage', {
                  type: 'number',
                  help: 'Used for new bills.',
                })}
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Invoice footer</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={form.invoiceFooter ?? ''}
                  onChange={(e) => set('invoiceFooter', e.target.value)}
                  disabled={!isAdmin}
                  placeholder="e.g. Thank you! Exchange within 7 days with this invoice."
                />
              </div>

              {status && (
                <div style={status.ok ? okBox : errBox}>
                  {status.ok ? (
                    <CheckCircle size={14} />
                  ) : (
                    <AlertCircle size={14} />
                  )}
                  <span>{status.message}</span>
                </div>
              )}

              {isAdmin && (
                <div>
                  <button
                    type="submit"
                    className="primary-action-btn"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save shop details'}
                  </button>
                </div>
              )}
            </>
          )}
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* This computer */}
          <div style={card}>
            <div style={cardTitle}>
              <Server size={18} color="#ef4444" /> This computer
            </div>
            <ServerAddressForm />
          </div>

          {/* My account */}
          <div style={card}>
            <div style={cardTitle}>
              <KeyRound size={18} color="#ef4444" /> My account
            </div>
            <span style={hint}>
              Change the password you use to sign in.
            </span>
            <div>
              <button
                type="button"
                className="secondary-btn"
                onClick={onChangePassword}
              >
                Change my password
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
