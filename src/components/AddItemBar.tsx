import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Category, Subcategory } from '../types';

interface AddItemBarProps {
  categories: Category[];
  subcategories: Subcategory[];
  onCreateSankalp: (payload: {
    title: string;
    category_id: number | null;
    subcategory_id: number | null;
  }) => Promise<void>;
  afterAdd?: React.ReactNode;
}

export default function AddItemBar({
  categories,
  subcategories,
  onCreateSankalp,
  afterAdd,
}: AddItemBarProps) {
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filteredSubcategories = useMemo(() => {
    if (!categoryId) return [];
    return subcategories.filter((s) => s.category_id === Number(categoryId));
  }, [subcategories, categoryId]);

  function handleCategoryChange(nextCat: string) {
    setCategoryId(nextCat);
    setSubcategoryId('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a title');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onCreateSankalp({
        title: title.trim(),
        category_id: categoryId ? Number(categoryId) : null,
        subcategory_id: subcategoryId ? Number(subcategoryId) : null,
      });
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

        <select
          value={categoryId}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className="soft-input h-10 px-3 text-xs shrink-0"
        >
          <option value="">Category (optional)</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        {categoryId && (
          <select
            value={subcategoryId}
            onChange={(e) => setSubcategoryId(e.target.value)}
            className="soft-input h-10 px-3 text-xs shrink-0"
          >
            <option value="">Subcategory (optional)</option>
            {filteredSubcategories.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.title}
              </option>
            ))}
          </select>
        )}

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
