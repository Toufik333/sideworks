'use client';

import React, { useState } from 'react';
import { AlertTriangle, WifiOff, RefreshCw, X, ExternalLink, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function DatabaseAlertModal({
  isOpen,
  onClose,
  dbStatus,
  onRetryConnection,
}) {
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryResult, setRetryResult] = useState(null);

  if (!isOpen) return null;

  const handleRetry = async () => {
    setIsRetrying(true);
    setRetryResult(null);
    try {
      const res = await onRetryConnection();
      if (res?.connected) {
        setRetryResult({ success: true, message: 'Connected to MongoDB successfully!' });
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setRetryResult({
          success: false,
          message: res?.message || 'Database is still not responding. Please check your IP whitelist in MongoDB Atlas.',
        });
      }
    } catch (err) {
      setRetryResult({
        success: false,
        message: 'Retry attempt failed. Make sure your IP is added to Mongo.',
      });
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        style={{
          maxWidth: '520px',
          border: '1.5px solid rgba(245, 158, 11, 0.45)',
          boxShadow: '0 0 35px rgba(245, 158, 11, 0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="db-modal-title"
      >
        <button className="modal-close-btn" onClick={onClose} title="Dismiss warning">
          <X size={20} />
        </button>

        {/* Warning Icon & Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              backgroundColor: 'rgba(245, 158, 11, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              border: '1px solid rgba(245, 158, 11, 0.35)',
            }}
          >
            <AlertTriangle size={24} color="#f59e0b" />
          </div>

          <div>
            <h2
              id="db-modal-title"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#fff',
              }}
            >
              Database Not Linked or Responding
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
              Connection to your MongoDB cluster could not be established.
            </p>
          </div>
        </div>

        {/* Highlighted Alert Notice */}
        <div
          style={{
            background: 'rgba(245, 158, 11, 0.08)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '0.9rem 1.1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fbbf24', fontWeight: 700, fontSize: '0.92rem' }}>
            <WifiOff size={16} />
            <span>Add Your IP to Mongo (Atlas Network Access)</span>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {dbStatus?.message ||
              'Database is not linked or responding. The most common reason is that your current internet IP address is not whitelisted in MongoDB Atlas.'}
          </p>
        </div>

        {/* Step-by-Step Fix Instructions */}
        <div
          style={{
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem 1.15rem',
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fff', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <ShieldCheck size={15} color="var(--accent-primary)" />
            <span>How to fix this in MongoDB Atlas:</span>
          </div>

          <ol style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', lineHeight: 1.4 }}>
            <li>
              Log into <a href="https://cloud.mongodb.com" target="_blank" rel="noreferrer" style={{ color: '#818cf8', textDecoration: 'underline', fontWeight: 600 }}>cloud.mongodb.com <ExternalLink size={12} style={{ display: 'inline' }} /></a>
            </li>
            <li>
              In the left sidebar under <strong>Security</strong>, click <strong>Network Access</strong>.
            </li>
            <li>
              Click the <strong>Add IP Address</strong> button.
            </li>
            <li>
              Select <strong>Add Current IP Address</strong> (or <code>0.0.0.0/0</code> to allow from any location).
            </li>
            <li>
              Click <strong>Confirm</strong> and wait 1–2 minutes for deployment.
            </li>
          </ol>
        </div>

        {/* Retry status message */}
        {retryResult && (
          <div
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: retryResult.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              border: `1px solid ${retryResult.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
              color: retryResult.success ? '#34d399' : '#fca5a5',
            }}
          >
            {retryResult.success ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{retryResult.message}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="tool-btn"
            style={{ padding: '0.55rem 1.15rem', fontSize: '0.88rem' }}
            onClick={onClose}
          >
            Continue in Local/Offline Mode
          </button>

          <button
            type="button"
            id="db-retry-btn"
            className="btn-send-again"
            style={{ padding: '0.55rem 1.25rem', fontSize: '0.88rem', margin: 0 }}
            onClick={handleRetry}
            disabled={isRetrying}
          >
            <RefreshCw size={15} className={isRetrying ? 'sync-dot saving' : ''} />
            <span>{isRetrying ? 'Checking Connection...' : 'Retry Connection'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
