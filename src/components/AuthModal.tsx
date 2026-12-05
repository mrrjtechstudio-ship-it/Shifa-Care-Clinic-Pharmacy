'use client';

import React, { useEffect, useState } from 'react';
import { LockKeyhole, ShieldCheck, Stethoscope, UserPlus, X } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    adminConfigured,
    loginWithEmail,
    registerPatient,
    setupFirstAdmin,
  } = useClinic();

  const [mode, setMode] = useState<'login' | 'register' | 'setup_admin'>(
    adminConfigured ? 'login' : 'setup_admin'
  );
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (adminConfigured && mode === 'setup_admin') {
      setMode('login');
    }
  }, [adminConfigured, mode]);

  useEffect(() => {
    if (authModalOpen) {
      setError(null);
      setPassword('');
    }
  }, [authModalOpen]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'setup_admin') {
        await setupFirstAdmin({
          displayName: name.trim() || 'Dr. Tariq Rahman',
          email: email.trim(),
          password,
        });
      } else if (mode === 'register') {
        await registerPatient({
          displayName: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
      } else {
        await loginWithEmail(email.trim(), password);
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-bold text-slate-900">
              Account &amp; Clinic Sign-In
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hashed password authentication with Patient, Staff, and Doctor Admin access.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close sign-in modal"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mt-4 flex gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Patient Register
          </button>
          {!adminConfigured && (
            <button
              type="button"
              onClick={() => {
                setMode('setup_admin');
                setError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                mode === 'setup_admin' ? 'bg-white text-teal-800 shadow-sm' : 'text-teal-700'
              }`}
            >
              Setup Admin
            </button>
          )}
        </div>

        {!adminConfigured && mode !== 'setup_admin' && (
          <div className="mt-3 p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-center justify-between gap-2">
            <span>First run: claim the Doctor Admin password.</span>
            <button
              type="button"
              onClick={() => setMode('setup_admin')}
              className="font-semibold underline whitespace-nowrap cursor-pointer"
            >
              Claim Admin
            </button>
          </div>
        )}

        {error && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'setup_admin' && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
              <Stethoscope className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
              <p>
                Set up the primary Doctor Admin account. This one-time claim locks automatically as
                soon as the admin password is saved.
              </p>
            </div>
          )}

          {(mode === 'register' || mode === 'setup_admin') && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1">
                {mode === 'setup_admin' ? 'Doctor / Admin Name' : 'Full Name'}
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={mode === 'setup_admin' ? 'Dr. Tariq Rahman' : 'Patient full name'}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                required={mode === 'register'}
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+8801712345678"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                mode === 'setup_admin' ? 'admin@shifacareclinic.com' : 'you@example.com'
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                mode === 'setup_admin' ? 'Minimum 8 characters' : 'Minimum 6 characters'
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {mode === 'setup_admin' ? (
              <>
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Saving Admin...' : 'Claim Doctor Admin Account'}
              </>
            ) : mode === 'register' ? (
              <>
                <UserPlus className="w-4 h-4" />
                {loading ? 'Creating Account...' : 'Create Patient Account'}
              </>
            ) : (
              <>
                <LockKeyhole className="w-4 h-4" />
                {loading ? 'Signing In...' : 'Sign In'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
