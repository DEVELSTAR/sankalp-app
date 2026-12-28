import React, { useEffect, useMemo, useState } from 'react';
import { Check, Edit3, Eye, FolderPlus, Trash2, X } from 'lucide-react';
import { htmlToPlainText, sanitizeRichHtml } from '../lib/richText';
import { Category, NoteRecord, Subcategory } from '../types';
import RichTextEditor from './RichTextEditor';

interface NoteModalProps {
  open: boolean;
  editingNote: NoteRecord | null;
  initialMode?: 'read' | 'edit';
  categories: Category[];
  subcategories: Subcategory[];
  defaultCategoryId?: number | null;
  defaultSubcategoryId?: number | null;
  onClose: () => void;
  onOpenCategoryModal: () => void;
  onDelete?: (note: NoteRecord) => Promise<void>;
  onSave: (payload: {
    id?: number;
    title: string;
    content: string;
    category_id: number | null;
    subcategory_id: number | null;
  }) => Promise<void>;
}

export default function NoteModal({
  open,
  editingNote,
  initialMode = 'edit',
  categories,
  subcategories,
  defaultCategoryId,
  defaultSubcategoryId,
  onClose,
  onOpenCategoryModal,
  onDelete,
  onSave,
}: NoteModalProps) {
  const [mode, setMode] = useState<'read' | 'edit'>(initialMode);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [editorKey, setEditorKey] = useState('modal-init');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingNote) {
      setMode(initialMode);
      setTitle(editingNote.title);
      setContent(editingNote.content);
      setCategoryId(editingNote.category_id ? String(editingNote.category_id) : '');
      setSubcategoryId(editingNote.subcategory_id ? String(editingNote.subcategory_id) : '');
      setEditorKey(`edit-${editingNote.id}-${editingNote.updated_at}`);
    } else {
      setMode('edit');
      setTitle('');
      setContent('');
      setCategoryId(defaultCategoryId ? String(defaultCategoryId) : '');
      setSubcategoryId(defaultSubcategoryId ? String(defaultSubcategoryId) : '');
      setEditorKey(`new-${Date.now()}`);
    }
    setError('');
  }, [open, editingNote, initialMode, defaultCategoryId, defaultSubcategoryId]);

  const filteredSubs = useMemo(() => {
    if (!categoryId) return [];
    return subcategories.filter((s) => s.category_id === Number(categoryId));
  }, [subcategories, categoryId]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Note title is required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        id: editingNote?.id,
        title: title.trim(),
        content: sanitizeRichHtml(content),
        category_id: categoryId ? Number(categoryId) : null,
        subcategory_id: categoryId && subcategoryId ? Number(subcategoryId) : null,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not save note.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl surface-panel p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="font-display font-semibold text-base truncate">
              {!editingNote ? 'New Note' : mode === 'read' ? editingNote.title : 'Edit Note'}
            </h2>
            {editingNote && (editingNote.category_title || editingNote.subcategory_title) && mode === 'read' && (
              <span className="minimal-pill shrink-0">
                {[editingNote.category_title, editingNote.subcategory_title]
                  .filter(Boolean)
                  .join(' / ')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {editingNote && (
              <div
                className="inline-flex p-0.5 rounded-xl border"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setMode('read')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-all"
                  style={
                    mode === 'read'
                      ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  <Eye className="w-3 h-3" />
                  <span>Read</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('edit')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-all"
                  style={
                    mode === 'edit'
                      ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
            )}

            {editingNote && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(editingNote);
                  onClose();
                }}
                title="Delete note"
                className="w-8 h-8 rounded-lg flex items-center justify-center muted-text hover:text-rose-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {mode === 'read' && editingNote ? (
          <div className="overflow-y-auto pr-1 space-y-4">
            <div
              className="rounded-xl border p-5 min-h-[260px]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            >
              {htmlToPlainText(editingNote.content) ? (
                <div
                  className="rich-content text-sm"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichHtml(editingNote.content),
                  }}
                />
              ) : (
                <p className="text-xs muted-text italic">No content yet.</p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium muted-text hover:opacity-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className="accent-btn px-5 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Note</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 overflow-y-auto pr-0.5">
            <div>
              <input
                type="text"
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Note title..."
                className="soft-input w-full px-4 py-2.5 font-display text-base font-bold"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategoryId('');
                }}
                className="soft-input h-9 px-3 text-xs min-w-[170px]"
              >
                <option value="">Category (optional)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>

              <select
                value={subcategoryId}
                disabled={!categoryId || filteredSubs.length === 0}
                onChange={(e) => setSubcategoryId(e.target.value)}
                className="soft-input h-9 px-3 text-xs min-w-[170px] disabled:opacity-50"
              >
                <option value="">
                  {!categoryId
                    ? 'Select category first'
                    : filteredSubs.length === 0
                      ? 'No subcategories'
                      : 'Subcategory (optional)'}
                </option>
                {filteredSubs.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onOpenCategoryModal}
                className="text-xs font-medium muted-text hover:opacity-100 inline-flex items-center gap-1 ml-auto"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>New Category</span>
              </button>
            </div>

            <RichTextEditor
              value={content}
              noteKey={editorKey}
              onChange={setContent}
              placeholder="Write your thoughts, outlines, lists, quotes, or links..."
            />

            {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

            <div className="flex justify-end gap-2 pt-1">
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
                className="accent-btn px-5 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Note'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
