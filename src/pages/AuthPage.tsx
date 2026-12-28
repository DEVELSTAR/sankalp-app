import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Flame, Lock, Mail, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PALETTES, useTheme } from '../context/ThemeContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const { palette, setPalette } = useTheme();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function switchMode(next: 'login' | 'register') {
    setMode(next);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (mode === 'register' && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-8">
      {/* Top Bar: Brand + Theme Picker */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Flame className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight">Sankalp</span>
        </div>

        <div
          className="inline-flex p-1 rounded-xl border gap-1"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-soft)',
          }}
        >
          {PALETTES.map((p) => {
            const active = palette === p.id;
            const ModeIcon = p.isDark ? Moon : Sun;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPalette(p.id)}
                title={p.label}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
                style={
                  active
                    ? { backgroundColor: 'var(--bg-surface)', color: 'var(--accent)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                <ModeIcon className="w-3.5 h-3.5" />
                <span>{p.modeLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Centered Auth Card */}
      <div className="w-full max-w-md mx-auto my-8">
        <div className="surface-panel p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 text-center">
            <h1 className="font-display font-bold text-2xl tracking-tight">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="text-xs muted-text">
              {mode === 'login'
                ? 'Sign in to access your Sankalps, streaks, and notes'
                : 'Start tracking your daily commitments and study notes'}
            </p>
          </div>

          {/* Mode Toggle */}
          <div
            className="grid grid-cols-2 p-1 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-soft)',
            }}
          >
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="py-2 rounded-lg text-xs font-semibold transition-all"
              style={
                mode === 'login'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className="py-2 rounded-lg text-xs font-semibold transition-all"
              style={
                mode === 'register'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold muted-text">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 muted-text absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                    className="soft-input w-full h-11 pl-10 pr-4 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold muted-text">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 muted-text absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="soft-input w-full h-11 pl-10 pr-4 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold muted-text">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 muted-text absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="soft-input w-full h-11 pl-10 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 muted-text hover:opacity-100"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-500 font-medium bg-rose-500/10 px-3 py-2 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="accent-btn w-full h-11 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>
                {submitting
                  ? mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      <p className="text-center text-[11px] muted-text">
        Sankalp — Daily Discipline &amp; Notes
      </p>
    </div>
  );
}
