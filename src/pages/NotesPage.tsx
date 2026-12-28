import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  FileText,
  Folder,
  FolderPlus,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import { htmlToPlainText } from '../lib/richText';
import { Category, NoteRecord, Subcategory } from '../types';
import CategoryModal from '../components/CategoryModal';
import NoteModal from '../components/NoteModal';

function formatTimestamp(ts?: string) {
  if (!ts) return '';
  const safe = ts.includes('T') ? ts : ts.replace(' ', 'T');
  const d = new Date(safe);
  if (Number.isNaN(d.getTime())) return ts.slice(0, 10);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);

  // Sidebar Filters
  const [query, setQuery] = useState('');
  const [filterCatId, setFilterCatId] = useState<string>('');
  const [filterSubId, setFilterSubId] = useState<string>('');
  const [expandedCats, setExpandedCats] = useState<Record<number, boolean>>({});

  // Popups
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryModalInitialId, setCategoryModalInitialId] = useState<number | null>(null);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteRecord | null>(null);
  const [noteModalMode, setNoteModalMode] = useState<'read' | 'edit'>('edit');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [nRes, cRes] = await Promise.all([api.getNotes(), api.getCategories()]);
      setNotes(nRes.notes);
      setCategories(cRes.categories);
      setSubcategories(cRes.subcategories);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const subsByCat = useMemo(() => {
    const map = new Map<number, Subcategory[]>();
    for (const sc of subcategories) {
      if (!map.has(sc.category_id)) map.set(sc.category_id, []);
      map.get(sc.category_id)!.push(sc);
    }
    return map;
  }, [subcategories]);

  const counts = useMemo(() => {
    const byCat = new Map<number, number>();
    const bySub = new Map<number, number>();
    let uncategorized = 0;

    for (const n of notes) {
      if (n.category_id === null) {
        uncategorized += 1;
      } else {
        byCat.set(n.category_id, (byCat.get(n.category_id) || 0) + 1);
        if (n.subcategory_id !== null) {
          bySub.set(n.subcategory_id, (bySub.get(n.subcategory_id) || 0) + 1);
        }
      }
    }

    return { total: notes.length, uncategorized, byCat, bySub };
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (filterCatId === 'UNCATEGORIZED') {
        if (n.category_id !== null) return false;
      } else if (filterCatId) {
        if (n.category_id !== Number(filterCatId)) return false;
        if (filterSubId && n.subcategory_id !== Number(filterSubId)) return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        htmlToPlainText(n.content).toLowerCase().includes(q) ||
        (n.category_title || '').toLowerCase().includes(q) ||
        (n.subcategory_title || '').toLowerCase().includes(q)
      );
    });
  }, [notes, query, filterCatId, filterSubId]);

  function openNewNoteModal() {
    setEditingNote(null);
    setNoteModalMode('edit');
    setNoteModalOpen(true);
  }

  function openNoteModal(note: NoteRecord, mode: 'read' | 'edit') {
    setEditingNote(note);
    setNoteModalMode(mode);
    setNoteModalOpen(true);
  }

  function openCategoryModal(catId: number | null = null) {
    setCategoryModalInitialId(catId);
    setCategoryModalOpen(true);
  }

  async function handleSaveNote(payload: {
    id?: number;
    title: string;
    content: string;
    category_id: number | null;
    subcategory_id: number | null;
  }) {
    if (payload.id) {
      await api.updateNote(payload.id, {
        title: payload.title,
        content: payload.content,
        category_id: payload.category_id,
        subcategory_id: payload.subcategory_id,
      });
    } else {
      await api.createNote({
        title: payload.title,
        content: payload.content,
        category_id: payload.category_id,
        subcategory_id: payload.subcategory_id,
      });
    }
    await loadAll();
  }

  async function handleDeleteNote(note: NoteRecord) {
    if (!window.confirm(`Delete note "${note.title}"?`)) return;
    await api.deleteNote(note.id);
    await loadAll();
  }

  const activeFilterCatNum =
    filterCatId && filterCatId !== 'UNCATEGORIZED' ? Number(filterCatId) : null;
  const activeFilterSubNum = filterSubId ? Number(filterSubId) : null;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <section className="surface-panel p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="accent-pill">
            <FileText className="w-3 h-3" />
            <span>Notebook</span>
          </span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Notes &amp; Ideas
          </h1>
          <p className="text-xs muted-text">
            Organize rich notes by Category &amp; Subcategory
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 muted-text absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes..."
              className="soft-input h-9 pl-8 pr-3 text-xs w-48 sm:w-56"
            />
          </div>

          <button
            type="button"
            onClick={() => openCategoryModal(activeFilterCatNum)}
            className="ghost-btn h-9 px-3.5 text-xs inline-flex items-center gap-1.5"
          >
            <FolderPlus className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span>New Category</span>
          </button>

          <button
            type="button"
            onClick={openNewNoteModal}
            className="accent-btn h-9 px-4 text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>
        </div>
      </section>

      {/* Sidebar (Categories) + Cards Grid (Notes by Title) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: Categories & Subcategories */}
        <aside className="lg:col-span-3 surface-panel overflow-hidden lg:sticky lg:top-6">
          <div
            className="px-4 py-3 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <span className="text-xs font-semibold uppercase tracking-wider muted-text">
              Categories
            </span>
            <button
              type="button"
              onClick={() => openCategoryModal(activeFilterCatNum)}
              title="New Category"
              className="w-6 h-6 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2 space-y-1">
            {/* All Notes */}
            <button
              type="button"
              onClick={() => {
                setFilterCatId('');
                setFilterSubId('');
              }}
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors"
              style={
                filterCatId === ''
                  ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                  : { color: 'var(--text-main)' }
              }
            >
              <span className="inline-flex items-center gap-2 truncate">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">All Notes</span>
              </span>
              <span className="font-mono text-[11px] opacity-75">{counts.total}</span>
            </button>

            {/* Category List with Nested Subcategories */}
            {categories.map((cat) => {
              const catSubs = subsByCat.get(cat.id) || [];
              const isCatSelected = filterCatId === String(cat.id) && filterSubId === '';
              const isCatActive = filterCatId === String(cat.id);
              const isExpanded = Boolean(expandedCats[cat.id] || isCatActive);
              const catCount = counts.byCat.get(cat.id) || 0;

              return (
                <div key={cat.id} className="space-y-0.5">
                  <div
                    className="w-full px-2 py-1.5 rounded-xl flex items-center justify-between gap-1 transition-colors"
                    style={
                      isCatSelected
                        ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                        : { color: 'var(--text-main)' }
                    }
                  >
                    <div className="flex items-center gap-1 min-w-0 flex-1">
                      {catSubs.length > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCats((prev) => ({ ...prev, [cat.id]: !isExpanded }))
                          }
                          className="w-5 h-5 rounded flex items-center justify-center muted-text hover:opacity-100 shrink-0"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                      ) : (
                        <span className="w-5 shrink-0" />
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setFilterCatId(String(cat.id));
                          setFilterSubId('');
                          if (catSubs.length > 0) {
                            setExpandedCats((prev) => ({ ...prev, [cat.id]: true }));
                          }
                        }}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left py-0.5 text-xs font-semibold"
                      >
                        <Folder className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        <span className="truncate">{cat.title}</span>
                      </button>
                    </div>

                    <span className="font-mono text-[11px] opacity-75 pr-1 shrink-0">
                      {catCount}
                    </span>
                  </div>

                  {isExpanded && catSubs.length > 0 && (
                    <div
                      className="ml-5 pl-2.5 border-l space-y-0.5"
                      style={{ borderColor: 'var(--border-soft)' }}
                    >
                      {catSubs.map((sub) => {
                        const isSubSelected =
                          filterCatId === String(cat.id) && filterSubId === String(sub.id);
                        const subCount = counts.bySub.get(sub.id) || 0;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setFilterCatId(String(cat.id));
                              setFilterSubId(String(sub.id));
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors"
                            style={
                              isSubSelected
                                ? {
                                    backgroundColor: 'var(--accent-soft)',
                                    color: 'var(--accent)',
                                    fontWeight: 600,
                                  }
                                : { color: 'var(--text-muted)' }
                            }
                          >
                            <span className="truncate">{sub.title}</span>
                            <span className="font-mono text-[10px] opacity-75 shrink-0">
                              {subCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Uncategorized */}
            {counts.uncategorized > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterCatId('UNCATEGORIZED');
                  setFilterSubId('');
                }}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors"
                style={
                  filterCatId === 'UNCATEGORIZED'
                    ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                <span className="truncate pl-4">Uncategorized</span>
                <span className="font-mono text-[11px] opacity-75">
                  {counts.uncategorized}
                </span>
              </button>
            )}
          </div>
        </aside>

        {/* Main Area: Note Cards by Title */}
        <div className="lg:col-span-9">
          {loading && notes.length === 0 ? (
            <div className="surface-panel p-14 text-center text-xs muted-text">
              Loading notes...
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="surface-panel p-14 text-center space-y-3">
              <FileText className="w-7 h-7 mx-auto muted-text opacity-50" />
              <div className="space-y-1">
                <p className="text-sm font-medium">No notes yet</p>
                <p className="text-xs muted-text">
                  Create your first note to see it here as a card
                </p>
              </div>
              <button
                type="button"
                onClick={openNewNoteModal}
                className="accent-btn px-4 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>New Note</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredNotes.map((note) => {
                const snippet = htmlToPlainText(note.content);
                return (
                  <div
                    key={note.id}
                    onClick={() => openNoteModal(note, 'read')}
                    className="surface-panel surface-card-interactive p-5 flex flex-col justify-between gap-3 cursor-pointer group min-h-[176px] relative overflow-hidden"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display font-semibold text-base leading-snug line-clamp-2">
                          {note.title}
                        </h2>
                        <div
                          className="flex items-center gap-0.5 shrink-0 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openNoteModal(note, 'edit')}
                            title="Edit note"
                            className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note)}
                            title="Delete note"
                            className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {(note.category_title || note.subcategory_title) && (
                        <div>
                          <span className="minimal-pill">
                            {[note.category_title, note.subcategory_title]
                              .filter(Boolean)
                              .join(' / ')}
                          </span>
                        </div>
                      )}

                      <p className="text-xs muted-text line-clamp-3 leading-relaxed">
                        {snippet || 'Empty note'}
                      </p>
                    </div>

                    <div
                      className="pt-2.5 border-t flex items-center justify-between text-[11px] font-mono muted-text"
                      style={{ borderColor: 'var(--border-soft)' }}
                    >
                      <span>{formatTimestamp(note.updated_at)}</span>
                      <span
                        className="font-sans font-semibold opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ color: 'var(--accent)' }}
                      >
                        Open →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Note Create / Read / Edit Popup Modal */}
      <NoteModal
        open={noteModalOpen}
        editingNote={editingNote}
        initialMode={noteModalMode}
        categories={categories}
        subcategories={subcategories}
        defaultCategoryId={activeFilterCatNum}
        defaultSubcategoryId={activeFilterSubNum}
        onClose={() => setNoteModalOpen(false)}
        onOpenCategoryModal={() => openCategoryModal(activeFilterCatNum)}
        onDelete={handleDeleteNote}
        onSave={handleSaveNote}
      />

      {/* Category & Subcategory Popup Modal */}
      <CategoryModal
        open={categoryModalOpen}
        categories={categories}
        subcategories={subcategories}
        initialCategoryId={categoryModalInitialId}
        onClose={() => setCategoryModalOpen(false)}
        onChanged={async (createdCategoryId) => {
          await loadAll();
          if (createdCategoryId && !filterCatId) {
            setFilterCatId(String(createdCategoryId));
          }
        }}
      />
    </div>
  );
}
