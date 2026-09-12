'use client';

import React, { useState } from 'react';
import { X, Lock, Mail, User, Sparkles, AlertCircle, ShieldCheck } from 'lucide-react';

export default function AuthModal({
  isOpen,
  onClose,
  onAuthSuccess,
  currentGuestProgress,
  onDbError,
}) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [honeypot, setHoneypot] = useState(''); // Bot trap field
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  // Client-side strict validation
  const validateForm = () => {
    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }

    if (!isLogin) {
      const trimmedUser = username.trim();
      if (trimmedUser.length < 2) {
        return 'Username must be at least 2 characters.';
      }
      if (trimmedUser.length > 50) {
        return 'Username cannot exceed 50 characters.';
      }
      if (password.length < 8) {
        return 'Password must be at least 8 characters long.';
      }
      if (!/[A-Z]/.test(password)) {
        return 'Password must contain at least one uppercase letter.';
      }
      if (!/[0-9]/.test(password)) {
        return 'Password must contain at least one number.';
      }
    } else {
      if (!password) {
        return 'Password is required.';
      }
    }

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Pre-flight client-side validation
    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin
      ? { email: email.trim(), password, guestProgress: currentGuestProgress, website_hp: honeypot }
      : { email: email.trim(), username: username.trim(), password, guestProgress: currentGuestProgress, website_hp: honeypot };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.dbDisconnected && onDbError) {
          onDbError(data.message);
          onClose();
          return;
        }
        throw new Error(data.message || 'Authentication failed. Please check your credentials.');
      }

      onAuthSuccess(data.user, data.progress);
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>

        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary-light)', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
            <ShieldCheck size={16} />
            <span>End-to-End Encrypted Session</span>
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 800 }}>
            {isLogin ? 'Welcome Back to ConvoPro' : 'Create Your Account'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            Save your spoken English progress automatically across sessions.
          </p>
        </div>

        <div className="modal-tabs">
          <button
            className={`modal-tab ${isLogin ? 'active' : ''}`}
            onClick={() => {
              setIsLogin(true);
              setErrorMsg('');
            }}
          >
            Log In
          </button>
          <button
            className={`modal-tab ${!isLogin ? 'active' : ''}`}
            onClick={() => {
              setIsLogin(false);
              setErrorMsg('');
            }}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.65rem 0.85rem',
              color: '#fca5a5',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {/* Honeypot field for automated bot trap (hidden from real users via CSS & accessibility tags) */}
          <div style={{ display: 'none', position: 'absolute', left: '-9999px' }} aria-hidden="true">
            <label htmlFor="website_hp">Leave this field blank</label>
            <input
              type="text"
              id="website_hp"
              name="website_hp"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          {!isLogin && (
            <div className="form-field">
              <label className="form-label">Username / Display Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Alex"
                required
                maxLength={50}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="you@example.com"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder={isLogin ? 'Enter your password' : 'Min 8 chars, 1 uppercase, 1 number'}
              required
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {!isLogin && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                Requirements: ≥ 8 characters, at least 1 uppercase letter and 1 number.
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn-auth-submit"
            disabled={isLoading}
            id="auth-submit-btn"
          >
            {isLoading
              ? 'Securing session...'
              : isLogin
              ? 'Log In & Sync Progress'
              : 'Sign Up & Save Progress'}
          </button>
        </form>

        <div className="auth-notice">
          🔒 <strong>Secure Session:</strong> Passwords are encrypted with 12-round salted bcrypt hashing and stored with strict schema controls.
        </div>
      </div>
    </div>
  );
}
