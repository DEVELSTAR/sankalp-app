import React, { useState } from 'react';
import { Plus } from 'lucide-react';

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
    <div className="surface-panel p-3.5 flex flex-col xl:flex-row xl:items-center gap-3">
      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError('');
          }}
          placeholder="Create a new Sankalp..."
          className="soft-input flex-1 min-w-[200px] h-10 px-4 text-sm"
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

      {afterAdd && (
        <div
          className="flex flex-wrap items-center gap-2.5 xl:pl-3 xl:border-l shrink-0"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          {afterAdd}
        </div>
      )}
    </div>
  );
}
