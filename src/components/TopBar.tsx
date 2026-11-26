import React, { useState, useEffect } from 'react';
import {
  Search,
  Store,
  Calendar,
  ChevronDown,
  Minus,
  Square,
  X,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { UserSession } from '../types';
import { offlineSync, SyncState } from '../services/offlineSync';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  user: UserSession;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchQuery,
  onSearchChange,
  user,
  onLogout,
}) => {
  const [syncState, setSyncState] = useState<SyncState>(offlineSync.getState());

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

        {/* User Profile Badge */}
        <div
          className="user-profile-badge"
          onClick={onLogout}
          title="Click to Logout"
          style={{ cursor: 'pointer' }}
        >
          <div className="user-avatar-circle">
            {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'A'}
            <span className="user-online-dot" />
          </div>
          <span
            style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}
          >
            {user.fullName || 'Ajin'}
          </span>
          <span className={`role-tag ${user.role}`}>{user.role}</span>
          <ChevronDown size={12} color="#64748b" />
        </div>

        {/* Window Controls */}
        <div className="window-controls-group">
          <button type="button" className="window-btn" title="Minimize">
            <Minus size={13} />
          </button>
          <button type="button" className="window-btn" title="Maximize">
            <Square size={11} />
          </button>
          <button type="button" className="window-btn" title="Close">
            <X size={13} />
          </button>
        </div>
      </div>
    </header>
  );
};
