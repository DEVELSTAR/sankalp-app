import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronRight,
  Edit3,
  Flame,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import {
  OverviewSankalp,
  OverviewTask,
  SankalpOverviewResponse,
} from '../types';
import AddItemBar from '../components/AddItemBar';
import { EditingTarget } from '../components/EditItemModal';
import { diffDaysInclusive, formatShortDate, getTodayStr } from '../lib/date';

interface SankalpsPageProps {
  onEditTarget: (target: EditingTarget) => void;
  onRefreshParent: () => Promise<void>;
  refreshKey: number;
}

export default function SankalpsPage({
  onEditTarget,
  onRefreshParent,
  refreshKey,
}: SankalpsPageProps) {
  const [data, setData] = useState<SankalpOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'RETIRED' | 'ALL'>('ACTIVE');
  const [query, setQuery] = useState('');
  const [collapsedSankalps, setCollapsedSankalps] = useState<Record<number, boolean>>({});
  const [inlineTaskTitles, setInlineTaskTitles] = useState<Record<number, string>>({});
  const [addingSubtaskFor, setAddingSubtaskFor] = useState<number | null>(null);
  const [inlineSubTitles, setInlineSubTitles] = useState<Record<number, string>>({});
  const [editingSubId, setEditingSubId] = useState<number | null>(null);
  const [editingSubTitle, setEditingSubTitle] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getSankalpsOverview();
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, refreshKey]);

  const visibleSankalps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.sankalps || [])
      .filter((sk) => (statusFilter === 'ALL' ? true : sk.status === statusFilter))
      .map((sk) => {
        const filteredTasks = sk.tasks.filter((t) => {
          if (statusFilter !== 'ALL' && t.status !== statusFilter && sk.status === 'ACTIVE') {
            return false;
          }
          if (!q) return true;
          return (
            t.title.toLowerCase().includes(q) ||
            t.subtasks.some((st) => st.title.toLowerCase().includes(q))
          );
        });

        if (!q) return { ...sk, tasks: filteredTasks };
        const sankalpMatches = sk.title.toLowerCase().includes(q);
        if (!sankalpMatches && filteredTasks.length === 0) return null;
        return { ...sk, tasks: sankalpMatches ? sk.tasks : filteredTasks };
      })
      .filter(Boolean) as OverviewSankalp[];
  }, [data, statusFilter, query]);

  async function refreshAll() {
    await Promise.all([loadOverview(), onRefreshParent()]);
  }

  async function handleInlineAddTask(sankalpId: number, e: React.FormEvent) {
    e.preventDefault();
    const title = (inlineTaskTitles[sankalpId] || '').trim();
    if (!title) return;
    await api.createTask({ title, sankalp_id: sankalpId });
    setInlineTaskTitles((prev) => ({ ...prev, [sankalpId]: '' }));
    await refreshAll();
  }

  async function handleInlineAddSubtask(taskId: number, e: React.FormEvent) {
    e.preventDefault();
    const title = (inlineSubTitles[taskId] || '').trim();
    if (!title) return;
    await api.createSubtask(taskId, title);
    setInlineSubTitles((prev) => ({ ...prev, [taskId]: '' }));
    await refreshAll();
  }

  async function handleSubtaskRename(subId: number) {
    if (editingSubTitle.trim()) {
      await api.updateSubtask(subId, editingSubTitle.trim());
      await refreshAll();
    }
    setEditingSubId(null);
  }

  function renderTaskBlock(task: OverviewTask) {
    return (
      <div
        key={task.id}
        className="px-5 py-3.5 transition-colors"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 group">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span
              className={`text-sm font-medium ${
                task.status === 'RETIRED' ? 'line-through opacity-50' : ''
              }`}
            >
              {task.title}
            </span>

            {task.subtasks.length > 0 && (
              <span className="font-mono text-[11px] muted-text">
                {task.subtasks.length} subtask{task.subtasks.length > 1 ? 's' : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0 sm:opacity-55 sm:group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() =>
                setAddingSubtaskFor((curr) => (curr === task.id ? null : task.id))
              }
              title="Add subtask"
              className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onEditTarget({ type: 'TASK', item: task })}
              title="Edit task"
              className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            {task.status === 'ACTIVE' ? (
              <button
                type="button"
                onClick={async () => {
                  await api.updateTask(task.id, { status: 'RETIRED' });
                  await refreshAll();
                }}
                title="Retire task"
                className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-amber-500"
              >
                <Archive className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await api.updateTask(task.id, { status: 'ACTIVE' });
                  await refreshAll();
                }}
                title="Restore task"
                className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm(`Delete task "${task.title}"?`)) return;
                await api.deleteTask(task.id);
                await refreshAll();
              }}
              title="Delete task"
              className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-rose-500"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Subtasks under this Task */}
        {(task.subtasks.length > 0 || addingSubtaskFor === task.id) && (
          <div
            className="mt-2.5 ml-3 pl-4 border-l space-y-1.5"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            {task.subtasks.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between gap-2 py-0.5 group/sub"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                  {editingSubId === sub.id ? (
                    <input
                      type="text"
                      autoFocus
                      value={editingSubTitle}
                      onChange={(e) => setEditingSubTitle(e.target.value)}
                      onBlur={() => handleSubtaskRename(sub.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSubtaskRename(sub.id);
                        if (e.key === 'Escape') setEditingSubId(null);
                      }}
                      className="soft-input flex-1 px-2.5 py-0.5 text-xs"
                    />
                  ) : (
                    <span className="text-xs muted-text truncate">{sub.title}</span>
                  )}
                </div>

                <div className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover/sub:opacity-100 transition-opacity">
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
                    onClick={async () => {
                      await api.deleteSubtask(sub.id);
                      await refreshAll();
                    }}
                    className="w-6 h-6 rounded flex items-center justify-center muted-text hover:text-rose-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}

            {addingSubtaskFor === task.id && (
              <form
                onSubmit={(e) => handleInlineAddSubtask(task.id, e)}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  autoFocus
                  value={inlineSubTitles[task.id] || ''}
                  onChange={(e) =>
                    setInlineSubTitles((prev) => ({ ...prev, [task.id]: e.target.value }))
                  }
                  placeholder="Subtask title (press Enter)..."
                  className="soft-input flex-1 px-3 py-1.5 text-xs"
                />
                <button type="submit" className="accent-btn px-3.5 py-1.5 text-xs">
                  Add
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Full-Width Add Sankalp + Search & Filter Bar */}
      <AddItemBar
        onCreateSankalp={async (payload) => {
          await api.createSankalp(payload);
          await refreshAll();
        }}
        afterAdd={
          <>
            <div className="relative">
              <Search className="w-3.5 h-3.5 muted-text absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sankalp, task, subtask..."
                className="soft-input h-10 pl-8 pr-3 text-xs w-56"
              />
            </div>

            <div
              className="inline-flex p-1 rounded-xl border h-10 items-center"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            >
              {(['ACTIVE', 'RETIRED', 'ALL'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className="px-3 py-1 rounded-lg text-xs font-semibold transition-all"
                  style={
                    statusFilter === st
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  {st === 'ACTIVE' ? 'Active' : st === 'RETIRED' ? 'Retired' : 'All'}
                </button>
              ))}
            </div>
          </>
        }
      />

      {loading && !data ? (
        <div className="surface-panel p-14 text-center text-sm muted-text">
          Loading...
        </div>
      ) : visibleSankalps.length === 0 ? (
        <div className="surface-panel p-14 text-center text-xs muted-text">
          No matching sankalps found.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {visibleSankalps.map((sk) => {
            const isCollapsed = Boolean(collapsedSankalps[sk.id]);
            return (
              <div key={sk.id} className="surface-panel overflow-hidden">
                <div
                  className="px-5 py-4 border-b flex items-center justify-between gap-2 group"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-soft)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedSankalps((prev) => ({ ...prev, [sk.id]: !prev[sk.id] }))
                      }
                      className="w-6 h-6 rounded-lg flex items-center justify-center muted-text hover:opacity-100 shrink-0"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }}
                    >
                      <Flame className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <h2
                          className={`font-display font-semibold text-base truncate ${
                            sk.status === 'RETIRED' ? 'line-through opacity-50' : ''
                          }`}
                        >
                          {sk.title}
                        </h2>
                        <span className="font-mono text-[11px] muted-text">
                          {sk.tasks.length} task{sk.tasks.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      {sk.start_date && sk.end_date && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="minimal-pill font-mono">
                            {formatShortDate(sk.start_date)} → {formatShortDate(sk.end_date)} ·{' '}
                            {diffDaysInclusive(
                              String(sk.start_date).slice(0, 10),
                              String(sk.end_date).slice(0, 10)
                            )}
                            d
                          </span>
                          {getTodayStr() < String(sk.start_date).slice(0, 10) && (
                            <span className="accent-pill">Upcoming</span>
                          )}
                          {getTodayStr() > String(sk.end_date).slice(0, 10) && (
                            <span className="minimal-pill">Ended</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 sm:opacity-55 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => onEditTarget({ type: 'SANKALP', item: sk })}
                      title="Edit Sankalp"
                      className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {sk.status === 'ACTIVE' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.updateSankalp(sk.id, { status: 'RETIRED' });
                          await refreshAll();
                        }}
                        title="Retire Sankalp"
                        className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-amber-500"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.updateSankalp(sk.id, { status: 'ACTIVE' });
                          await refreshAll();
                        }}
                        title="Restore Sankalp"
                        className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete sankalp "${sk.title}" and its tasks?`)) return;
                        await api.deleteSankalp(sk.id);
                        await refreshAll();
                      }}
                      title="Delete Sankalp"
                      className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {!isCollapsed && (
                  <>
                    {sk.tasks.length === 0 ? (
                      <p className="px-5 py-4 text-xs muted-text">
                        No tasks under this sankalp yet.
                      </p>
                    ) : (
                      <div className="divide-y" style={{ borderColor: 'var(--border-soft)' }}>
                        {sk.tasks.map((task) => renderTaskBlock(task))}
                      </div>
                    )}

                    {sk.status === 'ACTIVE' && (
                      <form
                        onSubmit={(e) => handleInlineAddTask(sk.id, e)}
                        className="px-5 py-3 border-t flex items-center gap-2"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-soft)',
                        }}
                      >
                        <Plus className="w-3.5 h-3.5 muted-text shrink-0" />
                        <input
                          type="text"
                          value={inlineTaskTitles[sk.id] || ''}
                          onChange={(e) =>
                            setInlineTaskTitles((prev) => ({
                              ...prev,
                              [sk.id]: e.target.value,
                            }))
                          }
                          placeholder="Add task to this sankalp..."
                          className="flex-1 bg-transparent text-xs focus:outline-none py-1"
                        />
                        {(inlineTaskTitles[sk.id] || '').trim() && (
                          <button type="submit" className="accent-btn px-3.5 py-1 text-[11px]">
                            Add Task
                          </button>
                        )}
                      </form>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
