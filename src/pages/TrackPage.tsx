import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Flame,
  Minus,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { api } from '../services/api';
import { formatReadableDate, formatTinyDay } from '../lib/date';
import { TrackResponse } from '../types';

export default function TrackPage() {
  const [days, setDays] = useState<7 | 30>(7);
  const [filterSankalpId, setFilterSankalpId] = useState<number | null>(null);
  const [filterTaskId, setFilterTaskId] = useState<number | null>(null);
  const [filterSubtaskId, setFilterSubtaskId] = useState<number | null>(null);

  const [data, setData] = useState<TrackResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedSankalps, setExpandedSankalps] = useState<Record<number, boolean>>({});
  const [expandedTasks, setExpandedTasks] = useState<Record<number, boolean>>({});

  const loadTrack = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getTrack({
        days,
        sankalp_id: filterSankalpId,
        task_id: filterTaskId,
        subtask_id: filterSubtaskId,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [days, filterSankalpId, filterTaskId, filterSubtaskId]);

  useEffect(() => {
    loadTrack();
  }, [loadTrack]);

  useEffect(() => {
    if (filterSankalpId) {
      setExpandedSankalps((p) => ({ ...p, [filterSankalpId]: true }));
    }
    if (filterTaskId) {
      setExpandedTasks((p) => ({ ...p, [filterTaskId]: true }));
    }
  }, [filterSankalpId, filterTaskId]);

  const filterOptions = data?.filterOptions || [];

  const availableTasks = useMemo(() => {
    if (filterSankalpId) {
      return filterOptions.find((s) => s.id === filterSankalpId)?.tasks || [];
    }
    return filterOptions.flatMap((s) =>
      s.tasks.map((t) => ({ ...t, title: `${s.title} → ${t.title}` }))
    );
  }, [filterOptions, filterSankalpId]);

  const availableSubtasks = useMemo(() => {
    if (filterTaskId) {
      for (const s of filterOptions) {
        const found = s.tasks.find((t) => t.id === filterTaskId);
        if (found) return found.subtasks;
      }
      return [];
    }
    if (filterSankalpId) {
      const sk = filterOptions.find((s) => s.id === filterSankalpId);
      if (!sk) return [];
      return sk.tasks.flatMap((t) =>
        t.subtasks.map((st) => ({ ...st, title: `${t.title} → ${st.title}` }))
      );
    }
    return [];
  }, [filterOptions, filterSankalpId, filterTaskId]);

  function handleSankalpFilterChange(val: string) {
    const nextSk = val ? Number(val) : null;
    setFilterSankalpId(nextSk);
    setFilterTaskId(null);
    setFilterSubtaskId(null);
  }

  function handleTaskFilterChange(val: string) {
    const nextT = val ? Number(val) : null;
    setFilterTaskId(nextT);
    setFilterSubtaskId(null);
    if (nextT && !filterSankalpId) {
      const owner = filterOptions.find((s) => s.tasks.some((t) => t.id === nextT));
      if (owner) setFilterSankalpId(owner.id);
    }
  }

  function handleResetFilters() {
    setFilterSankalpId(null);
    setFilterTaskId(null);
    setFilterSubtaskId(null);
  }

  async function handleToggleCell(
    type: 'TASK' | 'SUBTASK',
    id: number,
    dateStr: string,
    currentlyDone: boolean
  ) {
    await api.toggleCompletion({
      type,
      id,
      date: dateStr,
      done: !currentlyDone,
    });
    await loadTrack();
  }

  const trend = data?.summary.trend || 'steady';
  const TrendIcon =
    trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendLabel =
    trend === 'up' ? 'Improving' : trend === 'down' ? 'Slipping' : 'Steady';

  const hasAnyFilter = Boolean(filterSankalpId || filterTaskId || filterSubtaskId);

  return (
    <div className="space-y-7">
      {/* Header + Filter Bar */}
      <section className="surface-panel p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="accent-pill">
            <BarChart3 className="w-3 h-3" />
            <span>Analytics</span>
          </span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Progress &amp; Streaks
          </h1>
          <p className="text-xs muted-text">
            Tracking from Dec 28, 2026 (up to last 7 or 30 days)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterSankalpId ?? ''}
            onChange={(e) => handleSankalpFilterChange(e.target.value)}
            className="soft-input h-9 px-3 text-xs min-w-[165px]"
          >
            <option value="">All Sankalps</option>
            {filterOptions.map((s) => (
              <option key={s.id} value={s.id}>
                Sankalp: {s.title}
              </option>
            ))}
          </select>

          <select
            value={filterTaskId ?? ''}
            onChange={(e) => handleTaskFilterChange(e.target.value)}
            className="soft-input h-9 px-3 text-xs min-w-[165px]"
          >
            <option value="">All Tasks</option>
            {availableTasks.map((t) => (
              <option key={t.id} value={t.id}>
                Task: {t.title}
              </option>
            ))}
          </select>

          <select
            value={filterSubtaskId ?? ''}
            disabled={availableSubtasks.length === 0}
            onChange={(e) => setFilterSubtaskId(e.target.value ? Number(e.target.value) : null)}
            className="soft-input h-9 px-3 text-xs min-w-[165px] disabled:opacity-50"
          >
            <option value="">
              {availableSubtasks.length === 0 ? 'No Subtasks' : 'All Subtasks'}
            </option>
            {availableSubtasks.map((st) => (
              <option key={st.id} value={st.id}>
                Subtask: {st.title}
              </option>
            ))}
          </select>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="ghost-btn h-9 px-3 text-xs inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}

          <div
            className="inline-flex p-1 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-soft)',
            }}
          >
            {([7, 30] as const).map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setDays(val)}
                className="px-3 py-1 rounded-lg text-xs font-semibold transition-all"
                style={
                  days === val
                    ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {val}d
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Stat Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-panel p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium muted-text">Current Streak</p>
            <p className="mt-2 font-mono text-3xl font-bold">
              {data?.summary.streak ?? 0}d
            </p>
          </div>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Flame className="w-4 h-4" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium muted-text">Yesterday</p>
            <p className="mt-2 font-mono text-3xl font-bold">
              {data && data.summary.yesterdayPercent !== null
                ? `${data.summary.yesterdayPercent}%`
                : '—'}
            </p>
          </div>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
          >
            <CalendarDays className="w-4 h-4" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium muted-text">Last 7 Days</p>
            <div className="mt-2 flex items-baseline gap-2.5 flex-wrap">
              <span className="font-mono text-3xl font-bold">
                {data ? `${data.summary.avg7d}%` : '—'}
              </span>
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold"
                style={{
                  color:
                    trend === 'up'
                      ? 'var(--accent)'
                      : trend === 'down'
                        ? '#e11d48'
                        : 'var(--text-muted)',
                }}
              >
                <TrendIcon className="w-3.5 h-3.5" />
                {trendLabel}
              </span>
            </div>
          </div>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <TrendIcon className="w-4 h-4" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium muted-text">Last 30 Days</p>
            <p className="mt-2 font-mono text-3xl font-bold">
              {data ? `${data.summary.avg30d}%` : '—'}
            </p>
          </div>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
          >
            <BarChart3 className="w-4 h-4" />
          </div>
        </div>
      </section>

      {/* Daily Completion Bar Chart */}
      {data && data.dates.length > 0 && (
        <section className="surface-panel p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold uppercase tracking-wider muted-text">
              Daily Completion ({data.dates.length}{' '}
              {data.dates.length === 1 ? 'day' : 'days'})
            </p>
            <span className="font-mono text-xs muted-text">
              Today: {data.summary.todayPercent}%
            </span>
          </div>

          <div className="flex items-end gap-2 h-36">
            {data.dailySeries.map((point) => {
              const heightPct = Math.max(10, point.percent);
              return (
                <div
                  key={point.date}
                  title={`${formatReadableDate(point.date)}: ${point.percent}%`}
                  className="flex-1 max-w-[52px] flex flex-col items-center justify-end h-full gap-1"
                >
                  {data.dates.length <= 14 && (
                    <span className="font-mono text-[10px] muted-text">
                      {point.percent}%
                    </span>
                  )}
                  <div
                    className="w-full rounded-xl transition-all"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor:
                        point.percent > 0 ? 'var(--accent)' : 'var(--bg-subtle)',
                      opacity:
                        point.percent === 100
                          ? 1
                          : point.percent >= 60
                            ? 0.78
                            : point.percent > 0
                              ? 0.5
                              : 1,
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-between mt-3 text-[11px] font-mono muted-text">
            <span>{formatReadableDate(data.dates[0])}</span>
            {data.dates.length > 1 && (
              <span>{formatReadableDate(data.dates[data.dates.length - 1])}</span>
            )}
          </div>
        </section>
      )}

      {/* 3-Level Habit Matrix */}
      <section className="surface-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <p className="text-xs font-semibold uppercase tracking-wider muted-text">
            Habit Matrix
          </p>
          <span className="text-xs muted-text">
            Expand Sankalps &amp; Tasks to toggle past completions
          </span>
        </div>

        {loading ? (
          <p className="text-xs muted-text py-8 text-center">Loading history...</p>
        ) : !data || data.matrix.length === 0 ? (
          <p className="text-xs muted-text py-8 text-center">
            No matching items to track.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th
                    className="sticky left-0 z-10 text-left text-[11px] font-semibold uppercase tracking-wider muted-text pb-3 pl-2 pr-4"
                    style={{ backgroundColor: 'var(--bg-surface)' }}
                  >
                    Sankalp / Task / Subtask
                  </th>
                  {data.dates.map((d) => {
                    const tiny = formatTinyDay(d);
                    return (
                      <th
                        key={d}
                        className="pb-3 px-1 text-center font-mono text-[10px] font-normal muted-text min-w-[40px]"
                      >
                        <div>{tiny.weekday}</div>
                        <div className="font-semibold" style={{ color: 'var(--text-main)' }}>
                          {tiny.day}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {data.matrix.map((sk) => {
                  const skExp = Boolean(
                    expandedSankalps[sk.id] ||
                      filterSankalpId ||
                      filterTaskId ||
                      filterSubtaskId
                  );
                  return (
                    <React.Fragment key={`sk-${sk.id}`}>
                      <tr className="border-t" style={{ borderColor: 'var(--border-soft)' }}>
                        <td
                          className="sticky left-0 z-10 py-3 pr-4 pl-2 min-w-[240px] max-w-[320px]"
                          style={{ backgroundColor: 'var(--bg-surface)' }}
                        >
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSankalps((p) => ({ ...p, [sk.id]: !skExp }))
                              }
                              className="w-5 h-5 rounded flex items-center justify-center muted-text hover:opacity-100 shrink-0"
                            >
                              {skExp ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{sk.title}</p>
                              <p className="text-[10px] font-mono muted-text">
                                avg {sk.avgPercent}%
                              </p>
                            </div>
                          </div>
                        </td>

                        {data.dates.map((d) => {
                          const cell = sk.days[d];
                          const pct = cell?.percent ?? 0;
                          return (
                            <td key={d} className="p-1 text-center">
                              <div
                                title={`${formatReadableDate(d)}: ${pct}%`}
                                className="w-7 h-7 rounded-lg text-[10px] font-mono font-semibold flex items-center justify-center mx-auto"
                                style={
                                  !cell
                                    ? { border: '1px dashed var(--border-soft)' }
                                    : cell.done
                                      ? {
                                          backgroundColor: 'var(--accent)',
                                          color: 'var(--accent-fg)',
                                        }
                                      : pct > 0
                                        ? {
                                            backgroundColor: 'var(--accent-soft)',
                                            color: 'var(--accent)',
                                          }
                                        : {
                                            backgroundColor: 'var(--bg-subtle)',
                                            color: 'var(--text-muted)',
                                          }
                                }
                              >
                                {cell ? (cell.done ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : pct > 0 ? pct : '') : ''}
                              </div>
                            </td>
                          );
                        })}
                      </tr>

                      {skExp &&
                        sk.tasks.map((t) => {
                          const tExp = Boolean(
                            expandedTasks[t.id] || filterTaskId || filterSubtaskId
                          );
                          return (
                            <React.Fragment key={`t-${t.id}`}>
                              <tr className="border-t" style={{ borderColor: 'var(--border-soft)' }}>
                                <td
                                  className="sticky left-0 z-10 py-2.5 pr-4 pl-8 min-w-[240px] max-w-[320px]"
                                  style={{ backgroundColor: 'var(--bg-surface)' }}
                                >
                                  <div className="flex items-center gap-1.5">
                                    {t.subtasks.length > 0 ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedTasks((p) => ({ ...p, [t.id]: !tExp }))
                                        }
                                        className="w-4 h-4 rounded flex items-center justify-center muted-text hover:opacity-100 shrink-0"
                                      >
                                        {tExp ? (
                                          <ChevronDown className="w-3 h-3" />
                                        ) : (
                                          <ChevronRight className="w-3 h-3" />
                                        )}
                                      </button>
                                    ) : (
                                      <span className="w-4 shrink-0" />
                                    )}
                                    <div className="min-w-0">
                                      <p className="text-xs font-medium truncate">{t.title}</p>
                                      <p className="text-[10px] font-mono muted-text">
                                        avg {t.avgPercent}%
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                {data.dates.map((d) => {
                                  const cell = t.days[d];
                                  const pct = cell?.percent ?? 0;
                                  const clickable = Boolean(cell) && !t.hasSubtasks;
                                  return (
                                    <td key={d} className="p-1 text-center">
                                      <button
                                        type="button"
                                        disabled={!clickable}
                                        onClick={() =>
                                          handleToggleCell('TASK', t.id, d, Boolean(cell?.done))
                                        }
                                        title={`${formatReadableDate(d)}: ${pct}%`}
                                        className={`w-7 h-7 rounded-lg text-[10px] font-mono font-semibold flex items-center justify-center mx-auto transition-transform ${
                                          clickable ? 'hover:scale-110 cursor-pointer' : 'cursor-default'
                                        }`}
                                        style={
                                          !cell
                                            ? { border: '1px dashed var(--border-soft)' }
                                            : cell.done
                                              ? {
                                                  backgroundColor: 'var(--accent)',
                                                  color: 'var(--accent-fg)',
                                                }
                                              : pct > 0
                                                ? {
                                                    backgroundColor: 'var(--accent-soft)',
                                                    color: 'var(--accent)',
                                                  }
                                                : {
                                                    backgroundColor: 'var(--bg-subtle)',
                                                    color: 'var(--text-muted)',
                                                  }
                                        }
                                      >
                                        {cell ? (cell.done ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : pct > 0 ? pct : '') : ''}
                                      </button>
                                    </td>
                                  );
                                })}
                              </tr>

                              {tExp &&
                                t.subtasks.map((st) => (
                                  <tr
                                    key={`st-${st.id}`}
                                    className="border-t"
                                    style={{ borderColor: 'var(--border-soft)' }}
                                  >
                                    <td
                                      className="sticky left-0 z-10 py-2 pr-4 pl-14 min-w-[240px] max-w-[320px]"
                                      style={{ backgroundColor: 'var(--bg-surface)' }}
                                    >
                                      <p className="text-[11px] muted-text truncate">{st.title}</p>
                                      <p className="text-[10px] font-mono muted-text">
                                        avg {st.avgPercent}%
                                      </p>
                                    </td>

                                    {data.dates.map((d) => {
                                      const cell = st.days[d];
                                      const clickable = Boolean(cell);
                                      return (
                                        <td key={d} className="p-1 text-center">
                                          <button
                                            type="button"
                                            disabled={!clickable}
                                            onClick={() =>
                                              handleToggleCell(
                                                'SUBTASK',
                                                st.id,
                                                d,
                                                Boolean(cell?.done)
                                              )
                                            }
                                            title={`${formatReadableDate(d)}: ${
                                              cell?.done ? 'Done' : 'Not done'
                                            }`}
                                            className={`w-6 h-6 rounded-md text-[10px] flex items-center justify-center mx-auto transition-transform ${
                                              clickable
                                                ? 'hover:scale-110 cursor-pointer'
                                                : 'cursor-default'
                                            }`}
                                            style={
                                              !cell
                                                ? { border: '1px dashed var(--border-soft)' }
                                                : cell.done
                                                  ? {
                                                      backgroundColor: 'var(--accent)',
                                                      color: 'var(--accent-fg)',
                                                    }
                                                  : {
                                                      backgroundColor: 'var(--bg-subtle)',
                                                      color: 'var(--text-muted)',
                                                    }
                                            }
                                          >
                                            {cell?.done && <Check className="w-3 h-3 stroke-[2.5]" />}
                                          </button>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                            </React.Fragment>
                          );
                        })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
