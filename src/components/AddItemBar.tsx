import React, { useState } from 'react';
import { Flame, Plus } from 'lucide-react';

interface AddItemBarProps {
  onCreateSankalp: (payload: { title: string }) => Promise<void>;
  afterAdd?: React.ReactNode;
}

export default function AddItemBar({
  onCreateSankalp,
  afterAdd,
}: AddItemBarProps) {
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a title');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onCreateSankalp({ title: title.trim() });
      setTitle('');
    } catch (err: any) {
      setError(err.message || 'Could not add');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="surface-panel p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <span className="accent-pill">
            <Flame className="w-3 h-3" />
            <span>Commitments</span>
          </span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Sankalps &amp; Tasks
          </h1>
        </div>
        {afterAdd && <div className="flex flex-wrap items-center gap-2.5">{afterAdd}</div>}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-wrap items-center gap-2.5 pt-3 border-t"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <input
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError('');
          }}
          placeholder="Create a new Sankalp (e.g., Morning Mastery, Deep Work)..."
          className="soft-input flex-1 min-w-[220px] h-10 px-4 text-sm"
        />

        <button
          type="submit"
          disabled={saving}
          className="accent-btn h-10 px-5 text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{saving ? 'Adding...' : 'Add Sankalp'}</span>
        </button>

        {error && <span className="text-xs text-rose-500 font-medium">{error}</span>}
      </form>
    </div>
  );
}
