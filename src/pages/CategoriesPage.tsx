import React, { useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { Category, SankalpRecord, Subcategory, TaskRecord } from '../types';

interface CategoriesPageProps {
  onRefreshParent: () => Promise<void>;
}

export default function CategoriesPage({ onRefreshParent }: CategoriesPageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [sankalps, setSankalps] = useState<SankalpRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);

  const [newCatTitle, setNewCatTitle] = useState('');
  const [newSubTitle, setNewSubTitle] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editingCatTitle, setEditingCatTitle] = useState('');
  const [editingSubId, setEditingSubId] = useState<number | null>(null);
  const [editingSubTitle, setEditingSubTitle] = useState('');

  async function loadAll() {
    const [cRes, sRes, tRes] = await Promise.all([
      api.getCategories(),
      api.getSankalps(),
      api.getTasks(),
    ]);
    setCategories(cRes.categories);
    setSubcategories(cRes.subcategories);
    setSankalps(sRes.sankalps);
    setTasks(tRes.tasks);

    if (
      cRes.categories.length > 0 &&
      (!selectedCatId || !cRes.categories.some((c) => c.id === selectedCatId))
    ) {
      setSelectedCatId(cRes.categories[0].id);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const visibleSubs = useMemo(
    () => subcategories.filter((s) => s.category_id === selectedCatId),
    [subcategories, selectedCatId]
  );

  const retiredSankalps = useMemo(
    () => sankalps.filter((s) => s.status === 'RETIRED'),
    [sankalps]
  );
  const retiredTasks = useMemo(
    () => tasks.filter((t) => t.status === 'RETIRED'),
    [tasks]
  );

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatTitle.trim()) return;
    const res = await api.createCategory(newCatTitle.trim());
    setNewCatTitle('');
    setSelectedCatId(res.category.id);
    await loadAll();
    await onRefreshParent();
  }

  async function handleAddSubcategory(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCatId || !newSubTitle.trim()) return;
    await api.createSubcategory(selectedCatId, newSubTitle.trim());
    setNewSubTitle('');
    await loadAll();
    await onRefreshParent();
  }

  async function handleRenameCategory(id: number) {
    if (editingCatTitle.trim()) {
      await api.updateCategory(id, editingCatTitle.trim());
      await loadAll();
      await onRefreshParent();
    }
    setEditingCatId(null);
  }

  async function handleRenameSubcategory(id: number) {
    if (editingSubTitle.trim()) {
      await api.updateSubcategory(id, editingSubTitle.trim());
      await loadAll();
      await onRefreshParent();
    }
    setEditingSubId(null);
  }

  async function handleDeleteCategory(cat: Category) {
    if (!window.confirm(`Delete category "${cat.title}" and its subcategories?`)) return;
    await api.deleteCategory(cat.id);
    await loadAll();
    await onRefreshParent();
  }

  async function handleDeleteSubcategory(sub: Subcategory) {
    await api.deleteSubcategory(sub.id);
    await loadAll();
    await onRefreshParent();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl tracking-tight">
          Categories &amp; Archive
        </h1>
        <p className="text-xs muted-text">
          Organize Categories and Subcategories for Notes, or restore retired items
        </p>
      </div>

      {/* Full-Width 3-Column Laptop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Col 1: Categories */}
        <div className="surface-panel overflow-hidden flex flex-col">
          <div
            className="px-5 py-3.5 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <span className="text-xs font-semibold uppercase tracking-wider muted-text">
              Categories
            </span>
            <span className="font-mono text-xs muted-text">{categories.length}</span>
          </div>

          <form
            onSubmit={handleAddCategory}
            className="p-3.5 border-b flex items-center gap-2"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <input
              type="text"
              value={newCatTitle}
              onChange={(e) => setNewCatTitle(e.target.value)}
              placeholder="New category title..."
              className="soft-input flex-1 h-9 px-3 text-xs"
            />
            <button
              type="submit"
              className="accent-btn h-9 px-3.5 text-xs inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          <div className="divide-y" style={{ borderColor: 'var(--border-soft)' }}>
            {categories.length === 0 ? (
              <p className="p-6 text-center text-xs muted-text">
                Add your first category above.
              </p>
            ) : (
              categories.map((cat) => {
                const isSelected = cat.id === selectedCatId;
                return (
                  <div
                    key={cat.id}
                    onClick={() => setSelectedCatId(cat.id)}
                    className="px-5 py-3 flex items-center justify-between gap-2 cursor-pointer transition-colors"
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
                      <span className="text-sm font-medium truncate">{cat.title}</span>
                    )}

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatTitle(cat.title);
                        }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Col 2: Subcategories */}
        <div className="surface-panel overflow-hidden flex flex-col">
          <div
            className="px-5 py-3.5 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <span className="text-xs font-semibold uppercase tracking-wider muted-text truncate">
              Subcategories{' '}
              {selectedCatId
                ? `— ${categories.find((c) => c.id === selectedCatId)?.title || ''}`
                : ''}
            </span>
            <span className="font-mono text-xs muted-text">{visibleSubs.length}</span>
          </div>

          <form
            onSubmit={handleAddSubcategory}
            className="p-3.5 border-b flex items-center gap-2"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <input
              type="text"
              disabled={!selectedCatId}
              value={newSubTitle}
              onChange={(e) => setNewSubTitle(e.target.value)}
              placeholder={
                selectedCatId ? 'New subcategory title...' : 'Select a category first'
              }
              className="soft-input flex-1 h-9 px-3 text-xs disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!selectedCatId}
              className="accent-btn h-9 px-3.5 text-xs inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          <div className="divide-y" style={{ borderColor: 'var(--border-soft)' }}>
            {!selectedCatId ? (
              <p className="p-6 text-center text-xs muted-text">
                Select or create a category on the left.
              </p>
            ) : visibleSubs.length === 0 ? (
              <p className="p-6 text-center text-xs muted-text">
                No subcategories under this category yet.
              </p>
            ) : (
              visibleSubs.map((sub) => (
                <div
                  key={sub.id}
                  className="px-5 py-3 flex items-center justify-between gap-2"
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
                    <span className="text-sm font-medium truncate">{sub.title}</span>
                  )}

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubId(sub.id);
                        setEditingSubTitle(sub.title);
                      }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubcategory(sub)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Col 3: Retired Archive */}
        <div className="surface-panel overflow-hidden flex flex-col">
          <div
            className="px-5 py-3.5 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <span className="text-xs font-semibold uppercase tracking-wider muted-text">
              Retired Archive
            </span>
            <span className="font-mono text-xs muted-text">
              {retiredSankalps.length + retiredTasks.length}
            </span>
          </div>

          {retiredSankalps.length === 0 && retiredTasks.length === 0 ? (
            <p className="p-8 text-center text-xs muted-text">Nothing retired yet.</p>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-soft)' }}>
              {retiredSankalps.map((s) => (
                <div
                  key={`s-${s.id}`}
                  className="px-5 py-3 flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="minimal-pill">Sankalp</span>
                    <span className="text-sm muted-text line-through truncate">{s.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.updateSankalp(s.id, { status: 'ACTIVE' });
                        await loadAll();
                        await onRefreshParent();
                      }}
                      className="minimal-pill hover:opacity-100"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteSankalp(s.id);
                        await loadAll();
                        await onRefreshParent();
                      }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {retiredTasks.map((t) => (
                <div
                  key={`t-${t.id}`}
                  className="px-5 py-3 flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="minimal-pill">Task</span>
                    <span className="text-sm muted-text line-through truncate">{t.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.updateTask(t.id, { status: 'ACTIVE' });
                        await loadAll();
                        await onRefreshParent();
                      }}
                      className="minimal-pill hover:opacity-100"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteTask(t.id);
                        await loadAll();
                        await onRefreshParent();
                      }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
