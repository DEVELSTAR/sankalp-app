import React, { useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import { Category, Subcategory } from '../types';

interface CategoryModalProps {
  open: boolean;
  categories: Category[];
  subcategories: Subcategory[];
  initialCategoryId?: number | null;
  onClose: () => void;
  onChanged: (createdCategoryId?: number) => Promise<void>;
}

export default function CategoryModal({
  open,
  categories,
  subcategories,
  initialCategoryId,
  onClose,
  onChanged,
}: CategoryModalProps) {
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [newCatTitle, setNewCatTitle] = useState('');
  const [newSubTitle, setNewSubTitle] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editingCatTitle, setEditingCatTitle] = useState('');
  const [editingSubId, setEditingSubId] = useState<number | null>(null);
  const [editingSubTitle, setEditingSubTitle] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialCategoryId && categories.some((c) => c.id === initialCategoryId)) {
      setSelectedCatId(initialCategoryId);
    } else if (categories.length > 0 && (!selectedCatId || !categories.some((c) => c.id === selectedCatId))) {
      setSelectedCatId(categories[0].id);
    }
    setEditingCatId(null);
    setEditingSubId(null);
  }, [open, initialCategoryId, categories, selectedCatId]);

  const visibleSubs = useMemo(
    () => subcategories.filter((s) => s.category_id === selectedCatId),
    [subcategories, selectedCatId]
  );

  if (!open) return null;

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatTitle.trim()) return;
    setSaving(true);
    try {
      const res = await api.createCategory(newCatTitle.trim());
      setNewCatTitle('');
      setSelectedCatId(res.category.id);
      await onChanged(res.category.id);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddSubcategory(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCatId || !newSubTitle.trim()) return;
    setSaving(true);
    try {
      await api.createSubcategory(selectedCatId, newSubTitle.trim());
      setNewSubTitle('');
      await onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function handleRenameCategory(id: number) {
    if (editingCatTitle.trim()) {
      await api.updateCategory(id, editingCatTitle.trim());
      await onChanged();
    }
    setEditingCatId(null);
  }

  async function handleRenameSubcategory(id: number) {
    if (editingSubTitle.trim()) {
      await api.updateSubcategory(id, editingSubTitle.trim());
      await onChanged();
    }
    setEditingSubId(null);
  }

  async function handleDeleteCategory(cat: Category) {
    if (!window.confirm(`Delete category "${cat.title}" and its subcategories?`)) return;
    await api.deleteCategory(cat.id);
    if (selectedCatId === cat.id) setSelectedCatId(null);
    await onChanged();
  }

  async function handleDeleteSubcategory(sub: Subcategory) {
    await api.deleteSubcategory(sub.id);
    await onChanged();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl surface-panel p-6 shadow-2xl space-y-5 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-semibold text-base">
              Categories &amp; Subcategories
            </h2>
            <p className="text-xs muted-text">
              Create or organize Categories and Subcategories for your Notes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New Category Form */}
        <form onSubmit={handleAddCategory} className="flex items-center gap-2">
          <input
            type="text"
            autoFocus
            value={newCatTitle}
            onChange={(e) => setNewCatTitle(e.target.value)}
            placeholder="New category title..."
            className="soft-input flex-1 h-10 px-3.5 text-sm"
          />
          <button
            type="submit"
            disabled={saving || !newCatTitle.trim()}
            className="accent-btn h-10 px-4 text-xs inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </form>

        {/* Categories & Subcategories 2-Column Manager */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto min-h-[240px]">
          {/* Categories List */}
          <div
            className="rounded-xl border overflow-hidden flex flex-col"
            style={{ borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-subtle)' }}
          >
            <div
              className="px-4 py-2.5 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-surface)' }}
            >
              <span className="text-xs font-semibold uppercase tracking-wider muted-text">
                Categories
              </span>
              <span className="font-mono text-xs muted-text">{categories.length}</span>
            </div>

            <div className="divide-y overflow-y-auto max-h-60" style={{ borderColor: 'var(--border-soft)' }}>
              {categories.length === 0 ? (
                <p className="p-5 text-center text-xs muted-text">No categories yet.</p>
              ) : (
                categories.map((cat) => {
                  const isSelected = cat.id === selectedCatId;
                  return (
                    <div
                      key={cat.id}
                      onClick={() => setSelectedCatId(cat.id)}
                      className="px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      style={{
                        backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent',
                        color: isSelected ? 'var(--accent)' : 'var(--text-main)',
                        borderColor: 'var(--border-soft)',
                      }}
                    >
                      {editingCatId === cat.id ? (
                        <input
                          type="text"
                          autoFocus
                          value={editingCatTitle}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setEditingCatTitle(e.target.value)}
                          onBlur={() => handleRenameCategory(cat.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRenameCategory(cat.id);
                            if (e.key === 'Escape') setEditingCatId(null);
                          }}
                          className="soft-input flex-1 px-2 py-1 text-xs"
                        />
                      ) : (
                        <span className="text-xs font-semibold truncate">{cat.title}</span>
                      )}

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setEditingCatTitle(cat.title);
                          }}
                          className="w-6 h-6 rounded flex items-center justify-center muted-text hover:opacity-100"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="w-6 h-6 rounded flex items-center justify-center muted-text hover:text-rose-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Subcategories List */}
          <div
            className="rounded-xl border overflow-hidden flex flex-col"
            style={{ borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-subtle)' }}
          >
            <div
              className="px-4 py-2.5 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-surface)' }}
            >
              <span className="text-xs font-semibold uppercase tracking-wider muted-text truncate">
                Subcategories
                {selectedCatId
                  ? ` — ${categories.find((c) => c.id === selectedCatId)?.title || ''}`
                  : ''}
              </span>
              <span className="font-mono text-xs muted-text">{visibleSubs.length}</span>
            </div>

            <form
              onSubmit={handleAddSubcategory}
              className="p-2.5 border-b flex items-center gap-1.5"
              style={{ borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-surface)' }}
            >
              <input
                type="text"
                disabled={!selectedCatId}
                value={newSubTitle}
                onChange={(e) => setNewSubTitle(e.target.value)}
                placeholder={selectedCatId ? 'New subcategory...' : 'Select category'}
                className="soft-input flex-1 h-8 px-2.5 text-xs disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!selectedCatId || saving || !newSubTitle.trim()}
                className="accent-btn h-8 px-3 text-xs inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="divide-y overflow-y-auto max-h-52" style={{ borderColor: 'var(--border-soft)' }}>
              {!selectedCatId ? (
                <p className="p-5 text-center text-xs muted-text">Select a category on the left.</p>
              ) : visibleSubs.length === 0 ? (
                <p className="p-5 text-center text-xs muted-text">No subcategories yet.</p>
              ) : (
                visibleSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2"
                    style={{ borderColor: 'var(--border-soft)' }}
                  >
                    {editingSubId === sub.id ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingSubTitle}
                        onChange={(e) => setEditingSubTitle(e.target.value)}
                        onBlur={() => handleRenameSubcategory(sub.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRenameSubcategory(sub.id);
                          if (e.key === 'Escape') setEditingSubId(null);
                        }}
                        className="soft-input flex-1 px-2 py-1 text-xs"
                      />
                    ) : (
                      <span className="text-xs font-medium truncate">{sub.title}</span>
                    )}

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubId(sub.id);
                          setEditingSubTitle(sub.title);
                        }}
                        className="w-6 h-6 rounded flex items-center justify-center muted-text hover:opacity-100"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubcategory(sub)}
                        className="w-6 h-6 rounded flex items-center justify-center muted-text hover:text-rose-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="accent-btn px-5 py-2 text-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
