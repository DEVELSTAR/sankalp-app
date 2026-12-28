import React, { useEffect, useState } from 'react';
import { Check, KeyRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AccountModal({ open, onClose }: AccountModalProps) {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!open || !user) return;
    setName(user.name);
    setCurrentPassword('');
    setNewPassword('');
    setError('');
    setSuccess('');
  }, [open, user]);

  if (!open || !user) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Name cannot be empty.');
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword && !currentPassword) {
      setError('Enter your current password to set a new password.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        ...(newPassword
          ? { current_password: currentPassword, new_password: newPassword }
          : {}),
      });
      setCurrentPassword('');
      setNewPassword('');
      setSuccess('Account updated.');
    } catch (err: any) {
      setError(err.message || 'Could not update account.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
      <div className="w-full max-w-md surface-panel p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-base">Account &amp; Password</h2>
              <p className="text-xs muted-text">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold muted-text mb-1">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="soft-input w-full h-10 px-3.5 text-sm"
            />
          </div>

          <div
            className="pt-3 border-t space-y-3"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <p className="text-xs font-semibold muted-text">Change Password (optional)</p>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              autoComplete="current-password"
              className="soft-input w-full h-10 px-3.5 text-sm"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 characters)"
              autoComplete="new-password"
              className="soft-input w-full h-10 px-3.5 text-sm"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-500 font-medium bg-rose-500/10 px-3 py-2 rounded-xl">
              {error}
            </p>
          )}
          {success && (
            <p
              className="text-xs font-medium px-3 py-2 rounded-xl flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{success}</span>
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium muted-text hover:opacity-100"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="accent-btn px-5 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
