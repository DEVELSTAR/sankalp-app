import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Category, SankalpRecord, Subcategory } from '../types';

export type EditingTarget =
  | {
      type: 'SANKALP';
      item: {
        id: number;
        title: string;
        category_id: number | null;
        subcategory_id: number | null;
      };
    }
  | {
      type: 'TASK';
      item: {
        id: number;
        sankalp_id: number;
        title: string;
      };
    };

interface EditItemModalProps {
  target: EditingTarget | null;
  categories: Category[];
  subcategories: Subcategory[];
  activeSankalps: SankalpRecord[];
  onClose: () => void;
  onSaveSankalp: (
    id: number,
    payload: {
      title: string;
      category_id: number | null;
      subcategory_id: number | null;
    }
  ) => Promise<void>;
  onSaveTask: (
    id: number,
    payload: {
      title: string;
      sankalp_id: number;
    }
  ) => Promise<void>;
}

export default function EditItemModal({
  target,
  categories,
  subcategories,
  activeSankalps,
  onClose,
  onSaveSankalp,
  onSaveTask,
}: EditItemModalProps) {
  const [title, setTitle] = useState('');
  const [sankalpId, setSankalpId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!target) return;
    setTitle(target.item.title);
    if (target.type === 'SANKALP') {
      setCategoryId(target.item.category_id ? String(target.item.category_id) : '');
      setSubcategoryId(target.item.subcategory_id ? String(target.item.subcategory_id) : '');
    } else {
      setSankalpId(String(target.item.sankalp_id));
    }
  }, [target]);

  const filteredSubs = useMemo(() => {
    if (!categoryId) return [];
    return subcategories.filter((s) => s.category_id === Number(categoryId));
  }, [subcategories, categoryId]);

  if (!target) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!target || !title.trim()) return;

    setSaving(true);
    try {
      if (target.type === 'SANKALP') {
        await onSaveSankalp(target.item.id, {
          title: title.trim(),
          category_id: categoryId ? Number(categoryId) : null,
          subcategory_id: subcategoryId ? Number(subcategoryId) : null,
        });
      } else {
        await onSaveTask(target.item.id, {
          title: title.trim(),
          sankalp_id: Number(sankalpId),
        });
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
      <div className="w-full max-w-md surface-panel p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-base">
            Edit {target.type === 'SANKALP' ? 'Sankalp' : 'Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs muted-text mb-1">Title</label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="soft-input w-full px-3.5 py-2 text-sm"
            />
          </div>

          {target.type === 'TASK' ? (
            <div>
              <label className="block text-xs muted-text mb-1">Sankalp</label>
              <select
                value={sankalpId}
                onChange={(e) => setSankalpId(e.target.value)}
                className="soft-input w-full px-3 py-2 text-sm"
              >
                {activeSankalps.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs muted-text mb-1">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setSubcategoryId('');
                  }}
                  className="soft-input w-full px-3 py-2 text-xs"
                >
                  <option value="">None</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs muted-text mb-1">Subcategory</label>
                <select
                  value={subcategoryId}
                  disabled={!categoryId}
                  onChange={(e) => setSubcategoryId(e.target.value)}
                  className="soft-input w-full px-3 py-2 text-xs disabled:opacity-50"
                >
                  <option value="">None</option>
                  {filteredSubs.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium muted-text hover:opacity-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="accent-btn px-5 py-2 text-xs"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
