'use client';

import React from 'react';
import { Sparkles, CheckCheck, Compass, User, LogOut, AlertTriangle, Database } from 'lucide-react';

export default function Header({
  activeTab,
  setActiveTab,
  doneCount,
  totalCount,
  user,
  onOpenAuth,
  onLogout,
  syncStatus,
  dbStatus,
  onOpenDbModal,
}) {
  return (
    <header className="site-header">
      <div className="header-inner">
        {/* Brand */}
        <div className="brand-logo" onClick={() => setActiveTab('deck')}>
          <div className="brand-logo-icon">
            <Sparkles size={18} color="#fff" />
          </div>
          <span>ConvoPro</span>
          <span className="brand-badge">Workbook Edition</span>
        </div>

        {/* View Switcher Tabs */}
        <nav className="nav-tabs" aria-label="Main Navigation">
          <button
            id="tab-deck-btn"
            className={`nav-tab-btn ${activeTab === 'deck' ? 'active' : ''}`}
            onClick={() => setActiveTab('deck')}
          >
            <Sparkles size={16} />
            <span>Practice Deck</span>
          </button>

          <button
            id="tab-done-btn"
            className={`nav-tab-btn ${activeTab === 'done' ? 'active' : ''}`}
            onClick={() => setActiveTab('done')}
          >
            <CheckCheck size={16} />
            <span>Done Section</span>
            {doneCount > 0 && <span className="nav-tab-badge">{doneCount}</span>}
          </button>

          <button
            id="tab-browse-btn"
            className={`nav-tab-btn ${activeTab === 'browse' ? 'active' : ''}`}
            onClick={() => setActiveTab('browse')}
          >
            <Compass size={16} />
            <span>Browse All</span>
            <span className="nav-tab-badge" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}>
              {totalCount}
            </span>
          </button>
        </nav>

        {/* Sync Status, Database Link Status, & User Auth */}
        <div className="header-actions">
          {/* Database Connectivity Indicator */}
          {dbStatus && !dbStatus.connected ? (
            <button
              id="db-warning-pill"
              className="sync-status-pill"
              style={{
                cursor: 'pointer',
                background: 'rgba(245, 158, 11, 0.15)',
                borderColor: 'rgba(245, 158, 11, 0.4)',
                color: '#fbbf24',
              }}
              onClick={onOpenDbModal}
              title="Database is not linked or responding. Click for fix instructions."
            >
              <AlertTriangle size={13} color="#fbbf24" />
              <span>DB Offline (Add IP)</span>
            </button>
          ) : (
            <div
              className="sync-status-pill"
              title={dbStatus?.connected ? 'Connected to MongoDB Atlas' : 'Local browser session'}
              onClick={onOpenDbModal}
              style={{ cursor: 'pointer' }}
            >
              <span
                className={`sync-dot ${
                  syncStatus === 'saving'
                    ? 'saving'
                    : dbStatus?.connected
                    ? 'saved'
                    : 'offline'
                }`}
              />
              <span>
                {syncStatus === 'saving'
                  ? 'Saving...'
                  : dbStatus?.connected
                  ? 'MongoDB Linked'
                  : 'Local Session'}
              </span>
            </div>
          )}

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <div className="user-btn" title={`Signed in as ${user.email}`}>
                <User size={15} />
                <span>{user.username}</span>
              </div>
              <button
                className="icon-circle-btn"
                style={{ width: '34px', height: '34px' }}
                onClick={onLogout}
                title="Log out"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button id="auth-modal-btn" className="user-btn" onClick={onOpenAuth}>
              <User size={15} />
              <span>Login / Sign Up</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
