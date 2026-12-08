import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Store,
  Calendar,
  ChevronDown,
  RefreshCw,
  WifiOff,
  KeyRound,
  LogOut,
} from 'lucide-react';
import { UserSession } from '../types';
import { offlineSync, SyncState } from '../services/offlineSync';
import { cartGuard } from '../services/cartGuard';
import { ConfirmDialog } from './ConfirmDialog';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  user: UserSession;
  onLogout: () => void;
  onChangePassword: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchQuery,
  onSearchChange,
  user,
  onLogout,
  onChangePassword,
}) => {
  const [syncState, setSyncState] = useState<SyncState>(offlineSync.getState());
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the profile menu when clicking anywhere else
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const cartCount = confirmLogout ? cartGuard.getCount() : 0;

  useEffect(() => {
    const unsubscribe = offlineSync.subscribe((state) => {
      setSyncState(state);
    });
    return unsubscribe;
  }, []);

  const todayStr = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="topbar">
      {/* Search Input with Ctrl + K */}
      <div className="search-box-container">
        <Search size={15} className="search-icon-pos" />
        <input
          type="text"
          className="search-input"
          placeholder="Search accessories, cars, wash services..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <span className="search-shortcut-badge">Ctrl + K</span>
      </div>

      {/* Right Actions */}
      <div className="topbar-right-actions">
        {/* SQL Server Connection & Live Sync Indicator */}
        {syncState.isOnline ? (
          <div
            className={`sync-status-pill online ${syncState.isSyncing ? 'syncing' : ''}`}
            title="Connected to Central SQL Server Database"
          >
            <span className="live-status-dot online" />
            <div className="sync-text-group">
              <span className="sync-title">
                {syncState.isSyncing
                  ? 'Syncing SQL Server...'
                  : 'SQL Server Connected'}
              </span>
              <span className="sync-pct-badge">
                {syncState.pendingCount > 0
                  ? `${syncState.syncProgressPct}% Synced (${syncState.pendingCount} pending)`
                  : '100% Synced'}
              </span>
            </div>

            {syncState.isSyncing && (
              <div className="sync-progress-bar-container">
                <div
                  className="sync-progress-bar-fill"
                  style={{ width: `${syncState.syncProgressPct}%` }}
                />
              </div>
            )}

            <button
              type="button"
              className="sync-action-btn"
              onClick={() => offlineSync.syncPendingBills()}
              title="Click to force sync pending bills with SQL Server"
              disabled={syncState.isSyncing}
            >
              <RefreshCw
                size={12}
                className={syncState.isSyncing ? 'spin-animate' : ''}
              />
            </button>
          </div>
        ) : (
          <div
            className="sync-status-pill offline"
            title="Network unreachable. Operating safely from local offline storage."
          >
            <span className="live-status-dot offline" />
            <div className="sync-text-group">
              <span className="sync-title">Offline Mode</span>
              <span className="sync-pct-badge offline">
                {syncState.pendingCount > 0
                  ? `${syncState.pendingCount} Offline Bills Pending`
                  : 'Local Storage Ready'}
              </span>
            </div>

            <button
              type="button"
              className="retry-sync-btn"
              onClick={() => offlineSync.checkConnectivity()}
              title="Retry connection to SQL Server"
            >
              <WifiOff size={12} />
              <span>Retry Server</span>
            </button>
          </div>
        )}

        {/* Store Selector Pill */}
        <div className="badge-pill">
          <Store size={14} color="#0f172a" />
          <span>Main Store</span>
          <ChevronDown size={12} color="#64748b" />
        </div>

        {/* Date Display Pill */}
        <div className="badge-pill">
          <Calendar size={14} color="#0f172a" />
          <span>{todayStr}</span>
          <ChevronDown size={12} color="#64748b" />
        </div>

        {/* User Profile: opens a menu (logging out asks first) */}
        <div style={{ position: 'relative' }} ref={menuRef}>
          <button
            type="button"
            className="user-profile-badge"
            onClick={() => setMenuOpen((o) => !o)}
            title="Your account"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            style={{ cursor: 'pointer', font: 'inherit' }}
          >
            <div className="user-avatar-circle">
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'A'}
              <span className="user-online-dot" />
            </div>
            <span
              style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}
            >
              {user.fullName || 'User'}
            </span>
            <span className={`role-tag ${user.role}`}>{user.role}</span>
            <ChevronDown size={12} color="#64748b" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 6px)',
                minWidth: 210,
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                padding: 6,
                zIndex: 50,
              }}
            >
              <div
                style={{
                  padding: '8px 10px',
                  borderBottom: '1px solid #f1f5f9',
                  marginBottom: 4,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                  {user.fullName}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                  {user.phoneNumber} &bull; {user.role}
                </div>
              </div>
              {[
                {
                  label: 'Change password',
                  icon: KeyRound,
                  action: () => {
                    setMenuOpen(false);
                    onChangePassword();
                  },
                },
                {
                  label: 'Log out',
                  icon: LogOut,
                  action: () => {
                    setMenuOpen(false);
                    setConfirmLogout(true);
                  },
                },
              ].map(({ label, icon: Icon, action }) => (
                <button
                  key={label}
                  type="button"
                  role="menuitem"
                  onClick={action}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    padding: '8px 10px',
                    background: 'none',
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                    color: '#0f172a',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = '#f1f5f9')
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = 'none')
                  }
                >
                  <Icon size={15} color="#475569" />
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {confirmLogout && (
        <ConfirmDialog
          title="Log out?"
          message={
            cartCount > 0 ? (
              <>
                The current bill has <strong>{cartCount} item(s)</strong> that
                haven't been billed yet. Logging out will clear them.
              </>
            ) : (
              'You will need your phone number and password to sign in again.'
            )
          }
          confirmLabel={cartCount > 0 ? 'Clear bill and log out' : 'Log out'}
          danger={cartCount > 0}
          onConfirm={() => {
            setConfirmLogout(false);
            onLogout();
          }}
          onCancel={() => setConfirmLogout(false)}
        />
      )}
    </header>
  );
};
