import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Flame,
  Minus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { api } from '../services/api';
import { formatReadableDate, formatShortDate, formatTinyDay } from '../lib/date';
import { PerSankalpTracker, TrackResponse } from '../types';

export default function TrackPage() {
  const [days, setDays] = useState<7 | 30>(7);
  const [data, setData] = useState<TrackResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsedSankalps, setCollapsedSankalps] = useState<Record<number, boolean>>({});
  const [expandedTasks, setExpandedTasks] = useState<Record<number, boolean>>({});

  const loadTrack = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getTrack({ days });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadTrack();
  }, [loadTrack]);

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

  function renderSankalpTracker(sk: PerSankalpTracker) {
    const isCollapsed = Boolean(collapsedSankalps[sk.id]);
    const trend = sk.summary.trend;
    const TrendIcon =
      trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
    const trendLabel =
      trend === 'up' ? 'Improving' : trend === 'down' ? 'Slipping' : 'Steady';

    return (
      <section key={sk.id} className="surface-panel overflow-hidden">
        {/* Top Progress Accent Bar (Overall Avg) */}
        <div className="h-1 w-full" style={{ backgroundColor: 'var(--bg-subtle)' }}>
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${sk.summary.overallAvg}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>

        {/* Sankalp Tracker Header */}
        <div
          className="px-5 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() =>
                setCollapsedSankalps((p) => ({ ...p, [sk.id]: !isCollapsed }))
              }
              className="w-7 h-7 mt-1 rounded-lg flex items-center justify-center muted-text hover:opacity-100 shrink-0"
              aria-label={isCollapsed ? 'Expand tracker' : 'Collapse tracker'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Flame className="w-5 h-5" />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-bold text-lg sm:text-xl tracking-tight truncate">
                  {sk.title}
                </h2>
                {sk.phase === 'UPCOMING' ? (
                  <span className="minimal-pill">Upcoming</span>
                ) : sk.phase === 'COMPLETED' ? (
                  <span className="minimal-pill">Completed Window</span>
                ) : (
                  <span className="accent-pill">
                    Day {Math.min(sk.daysElapsed, sk.totalDays)} of {sk.totalDays}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs muted-text font-mono">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatShortDate(sk.start_date)} → {formatShortDate(sk.end_date)} (
                  {sk.totalDays}d)
                </span>
              </div>
            </div>
          </div>

          {/* Quick Summary Badges when collapsed or visible */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-10 sm:pl-0">
            <span className="minimal-pill font-mono">
              Streak {sk.summary.streak}d
            </span>
            <span
              className="px-3 py-1 rounded-xl font-mono text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              Avg {sk.summary.overallAvg}%
            </span>
          </div>
        </div>

        {!isCollapsed && (
          <div className="p-5 sm:p-6 space-y-6">
            {sk.phase === 'UPCOMING' ? (
              <div
                className="rounded-2xl border p-6 text-center space-y-1"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              >
                <p className="text-sm font-semibold">
                  Scheduled to start on {formatShortDate(sk.start_date)}
                </p>
                <p className="text-xs muted-text">
                  Duration: {sk.totalDays} day{sk.totalDays === 1 ? '' : 's'} (until{' '}
                  {formatShortDate(sk.end_date)})
                </p>
              </div>
            ) : (
              <>
                {/* 4 Per-Sankalp KPI Tiles */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div
                    className="rounded-2xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-soft)',
                    }}
                  >
                    <p className="text-[11px] font-medium muted-text">Today</p>
                    <p className="mt-1 font-mono text-2xl font-bold">
                      {sk.summary.todayPercent !== null ? `${sk.summary.todayPercent}%` : '—'}
                    </p>
                  </div>

                  <div
                    className="rounded-2xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-soft)',
                    }}
                  >
                    <p className="text-[11px] font-medium muted-text">Streak</p>
                    <p className="mt-1 font-mono text-2xl font-bold">
                      {sk.summary.streak}d
                    </p>
                  </div>

                  <div
                    className="rounded-2xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-soft)',
                    }}
                  >
                    <p className="text-[11px] font-medium muted-text">7d Average</p>
                    <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                      <span className="font-mono text-2xl font-bold">
                        {sk.summary.avg7d}%
                      </span>
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-semibold"
                        style={{
                          color:
                            trend === 'up'
                              ? 'var(--accent)'
                              : trend === 'down'
                                ? '#e11d48'
                                : 'var(--text-muted)',
                        }}
                      >
                        <TrendIcon className="w-3 h-3" />
                        {trendLabel}
                      </span>
                    </div>
                  </div>

                  <div
                    className="rounded-2xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-soft)',
                    }}
                  >
                    <p className="text-[11px] font-medium muted-text">
                      Window Avg ({sk.daysElapsed}d)
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold">
                      {sk.summary.overallAvg}%
                    </p>
                  </div>
                </div>

                {/* Per-Sankalp Daily Bars */}
                {sk.dates.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider muted-text">
                        Daily Completion ({sk.dates.length}{' '}
                        {sk.dates.length === 1 ? 'day' : 'days'})
                      </p>
                      {sk.summary.yesterdayPercent !== null && (
                        <span className="font-mono text-[11px] muted-text">
                          Previous day: {sk.summary.yesterdayPercent}%
                        </span>
                      )}
                    </div>

                    <div className="flex items-end gap-2 h-28">
                      {sk.dailySeries.map((point) => {
                        const heightPct = Math.max(10, point.percent);
                        return (
                          <div
                            key={point.date}
                            title={`${formatReadableDate(point.date)}: ${point.percent}%`}
                            className="flex-1 max-w-[46px] flex flex-col items-center justify-end h-full gap-1"
                          >
                            {sk.dates.length <= 14 && (
                              <span className="font-mono text-[10px] muted-text">
                                {point.percent}%
                              </span>
                            )}
                            <div
                              className="w-full rounded-lg transition-all"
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

                    <div className="flex justify-between mt-2 text-[11px] font-mono muted-text">
                      <span>{formatReadableDate(sk.dates[0])}</span>
                      {sk.dates.length > 1 && (
                        <span>{formatReadableDate(sk.dates[sk.dates.length - 1])}</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Per-Sankalp Tasks & Subtasks Matrix */}
                {sk.tasks.length === 0 ? (
                  <p className="text-xs muted-text py-2">
                    No active tasks under this Sankalp yet. Add them on the{' '}
                    <Link
                      to="/sankalps"
                      className="font-semibold hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      Sankalps
                    </Link>{' '}
                    page.
                  </p>
                ) : (
                  <div className="overflow-x-auto pt-2 border-t" style={{ borderColor: 'var(--border-soft)' }}>
                    <table className="w-full border-collapse">
                      <thead>
                        <tr>
                          <th
                            className="sticky left-0 z-10 text-left text-[11px] font-semibold uppercase tracking-wider muted-text pb-3 pl-1 pr-4"
                            style={{ backgroundColor: 'var(--bg-surface)' }}
                          >
                            Tasks &amp; Subtasks
                          </th>
                          {sk.dates.map((d) => {
                            const tiny = formatTinyDay(d);
                            return (
                              <th
                                key={d}
                                className="pb-3 px-1 text-center font-mono text-[10px] font-normal muted-text min-w-[38px]"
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
                        {sk.tasks.map((t) => {
                          const tExp = Boolean(expandedTasks[t.id]);
                          return (
                            <React.Fragment key={`t-${t.id}`}>
                              <tr className="border-t" style={{ borderColor: 'var(--border-soft)' }}>
                                <td
                                  className="sticky left-0 z-10 py-2.5 pr-4 pl-1 min-w-[220px] max-w-[300px]"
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
                                      <p className="text-xs font-semibold truncate">{t.title}</p>
                                      <p className="text-[10px] font-mono muted-text">
                                        avg {t.avgPercent}%
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                {sk.dates.map((d) => {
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
                                        {cell
                                          ? cell.done
                                            ? <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                            : pct > 0
                                              ? pct
                                              : ''
                                          : ''}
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
                                      className="sticky left-0 z-10 py-2 pr-4 pl-7 min-w-[220px] max-w-[300px]"
                                      style={{ backgroundColor: 'var(--bg-surface)' }}
                                    >
                                      <p className="text-[11px] muted-text truncate">{st.title}</p>
                                      <p className="text-[10px] font-mono muted-text">
                                        avg {st.avgPercent}%
                                      </p>
                                    </td>

                                    {sk.dates.map((d) => {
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
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Window Selector (No Sankalp Filter) */}
      <section className="surface-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="accent-pill">
            <BarChart3 className="w-3 h-3" />
            <span>Analytics</span>
          </span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Tracker per Sankalp
          </h1>
          <p className="text-xs muted-text">
            {data
              ? `${data.sankalps.length} active Sankalp${data.sankalps.length === 1 ? '' : 's'} · Tracking from Dec 28, 2026`
              : 'Tracking from Dec 28, 2026'}
          </p>
        </div>

        <div
          className="inline-flex p-1 rounded-xl border self-start sm:self-auto"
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
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={
                days === val
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Last {val}d
            </button>
          ))}
        </div>
      </section>

      {/* Per-Sankalp Tracker Cards */}
      {loading && !data ? (
        <div className="surface-panel p-14 text-center text-xs muted-text">
          Loading Sankalp trackers...
        </div>
      ) : !data || data.sankalps.length === 0 ? (
        <div className="surface-panel p-14 text-center space-y-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold">No active Sankalps to track yet</p>
            <p className="text-xs muted-text">
              Create a Sankalp with its duration to see its dedicated tracker here
            </p>
          </div>
          <Link to="/sankalps" className="accent-btn inline-flex px-4 py-2 text-xs">
            Create Sankalp
          </Link>
        </div>
      ) : (
        <div className="space-y-6">{data.sankalps.map(renderSankalpTracker)}</div>
      )}
    </div>
  );
}
