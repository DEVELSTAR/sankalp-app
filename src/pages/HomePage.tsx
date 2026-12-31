import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import {
  diffDaysInclusive,
  formatReadableDate,
  getTodayStr,
  shiftDateStr,
  TRACKER_START_DATE,
} from '../lib/date';
import { HomeResponse } from '../types';

export default function HomePage() {
  const todayStr = getTodayStr();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [data, setData] = useState<HomeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHome = useCallback(async (dateToLoad: string) => {
    setLoading(true);
    try {
      const res = await api.getHome(dateToLoad);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome(selectedDate);
  }, [selectedDate, loadHome]);

  async function handleToggle(type: 'TASK' | 'SUBTASK', id: number, nextDone: boolean) {
    setData((prev) => {
      if (!prev) return prev;
      let completedTasks = 0;
      let totalTasks = 0;

      const nextSankalps = prev.sankalps.map((sk) => {
        const nextTasks = sk.tasks.map((t) => {
          let updatedTask = t;
          if (type === 'TASK' && t.id === id) {
            updatedTask = {
              ...t,
              done: nextDone,
              progress: nextDone ? 100 : 0,
              doneCount: nextDone ? 1 : 0,
            };
          } else if (type === 'SUBTASK' && t.hasSubtasks) {
            const nextSubs = t.subtasks.map((st) =>
              st.id === id ? { ...st, done: nextDone } : st
            );
            const doneCount = nextSubs.filter((s) => s.done).length;
            const progress = Math.round((doneCount / nextSubs.length) * 100);
            updatedTask = {
              ...t,
              subtasks: nextSubs,
              doneCount,
              done: doneCount === nextSubs.length,
              progress,
            };
          }
          totalTasks += 1;
          if (updatedTask.done) completedTasks += 1;
          return updatedTask;
        });

        const skDoneCount = nextTasks.filter((t) => t.done).length;
        const skProgress =
          nextTasks.length > 0
            ? Math.round(nextTasks.reduce((s, t) => s + t.progress, 0) / nextTasks.length)
            : 0;

        return {
          ...sk,
          tasks: nextTasks,
          doneCount: skDoneCount,
          progress: skProgress,
          done: nextTasks.length > 0 && skDoneCount === nextTasks.length,
        };
      });

      const dayPercent =
        totalTasks > 0
          ? Math.round(
              nextSankalps.reduce(
                (sum, sk) => sum + sk.tasks.reduce((ts, t) => ts + t.progress, 0),
                0
              ) / totalTasks
            )
          : 0;

      return {
        ...prev,
        sankalps: nextSankalps,
        summary: { dayPercent, completedTasks, totalTasks },
      };
    });

    await api.toggleCompletion({ type, id, done: nextDone, date: selectedDate });
  }

  const isToday = selectedDate === todayStr;
  const isAtStartDate = selectedDate <= TRACKER_START_DATE;

  const pct = data?.summary.dayPercent ?? 0;
  const completedTasks = data?.summary.completedTasks ?? 0;
  const totalTasks = data?.summary.totalTasks ?? 0;
  const allComplete = totalTasks > 0 && pct === 100;

  // Progress Ring geometry
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="space-y-7">
      {/* Hero Summary Banner */}
      <section className="surface-panel p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="accent-pill">
              <Calendar className="w-3 h-3" />
              <span>{isToday ? 'Today’s Discipline' : 'Daily Log'}</span>
            </span>
            {allComplete && (
              <span className="accent-pill">
                <Award className="w-3 h-3" />
                <span>100% Complete</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
              {formatReadableDate(selectedDate)}
            </h1>

            <div
              className="inline-flex items-center gap-1 rounded-xl p-1 border"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (!isAtStartDate) setSelectedDate(shiftDateStr(selectedDate, -1));
                }}
                disabled={isAtStartDate}
                className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100 disabled:opacity-30"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                disabled={isToday}
                className="px-2.5 h-7 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                style={{
                  backgroundColor: isToday ? 'var(--bg-surface)' : 'transparent',
                  color: 'var(--text-main)',
                }}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDateStr(selectedDate, 1))}
                disabled={isToday}
                className="w-7 h-7 rounded-lg flex items-center justify-center muted-text hover:opacity-100 disabled:opacity-30"
                aria-label="Next day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Circular Progress Ring + Stats */}
        <div
          className="flex items-center gap-4 px-4 py-3 rounded-2xl border self-start lg:self-auto"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="var(--border-soft)"
                strokeWidth="5"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <span className="absolute font-mono text-xs font-bold">{pct}%</span>
          </div>

          <div className="space-y-0.5 pr-1">
            <p className="text-xs font-semibold uppercase tracking-wider muted-text">
              Daily Score
            </p>
            <p className="font-display font-bold text-lg leading-tight">
              {completedTasks} of {totalTasks}{' '}
              <span className="text-xs font-normal muted-text">
                task{totalTasks === 1 ? '' : 's'} done
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Sankalp Checklist Cards Grid */}
      {loading && !data ? (
        <div className="surface-panel p-14 text-center text-sm muted-text">
          Loading daily checklist...
        </div>
      ) : !data || data.sankalps.length === 0 ? (
        <div className="surface-panel p-14 text-center space-y-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold">No active Sankalps yet</p>
            <p className="text-xs muted-text">
              Create a Sankalp to begin tracking your daily commitments
            </p>
          </div>
          <Link to="/sankalps" className="accent-btn inline-flex px-4 py-2 text-xs">
            Create your first Sankalp
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5 items-start">
          {data.sankalps.map((sk) => (
            <div key={sk.id} className="surface-panel overflow-hidden relative">
              {/* Top Progress Hairline */}
              <div
                className="h-1 w-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${sk.progress}%`, backgroundColor: 'var(--accent)' }}
                />
              </div>

              {/* Sankalp Card Header */}
              <div
                className="px-5 py-4 border-b flex items-center justify-between gap-3"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                    style={
                      sk.done
                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                        : { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                    }
                  >
                    <Flame className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-base leading-snug truncate">
                      {sk.title}
                    </h2>
                    {sk.start_date && sk.end_date && (
                      <p className="text-[11px] font-mono muted-text mt-0.5">
                        Day {Math.max(1, diffDaysInclusive(sk.start_date, selectedDate))} of{' '}
                        {diffDaysInclusive(sk.start_date, sk.end_date)}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className="px-2.5 py-1 rounded-xl font-mono text-xs font-semibold shrink-0"
                  style={
                    sk.done
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  {sk.doneCount}/{sk.totalCount} · {sk.progress}%
                </span>
              </div>

              {/* Tasks List */}
              {sk.tasks.length === 0 ? (
                <p className="px-5 py-5 text-xs muted-text">
                  No tasks yet. Add them on the{' '}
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
                <div className="divide-y" style={{ borderColor: 'var(--border-soft)' }}>
                  {sk.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="px-5 py-3.5 transition-colors"
                      style={{ borderColor: 'var(--border-soft)' }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {task.hasSubtasks ? (
                            <div
                              className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                              style={
                                task.done
                                  ? {
                                      backgroundColor: 'var(--accent)',
                                      borderColor: 'var(--accent)',
                                      color: 'var(--accent-fg)',
                                    }
                                  : {
                                      borderColor:
                                        task.doneCount > 0 ? 'var(--accent)' : 'var(--border-strong)',
                                      backgroundColor:
                                        task.doneCount > 0 ? 'var(--accent-soft)' : 'transparent',
                                    }
                              }
                            >
                              {task.done && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggle('TASK', task.id, !task.done)}
                              className="w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all active:scale-90"
                              style={
                                task.done
                                  ? {
                                      backgroundColor: 'var(--accent)',
                                      borderColor: 'var(--accent)',
                                      color: 'var(--accent-fg)',
                                    }
                                  : { borderColor: 'var(--border-strong)' }
                              }
                              aria-label={`Mark ${task.title}`}
                            >
                              {task.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </button>
                          )}

                          <span
                            onClick={() => {
                              if (!task.hasSubtasks) handleToggle('TASK', task.id, !task.done);
                            }}
                            className={`text-sm font-medium ${
                              !task.hasSubtasks ? 'cursor-pointer select-none' : ''
                            } ${task.done ? 'line-through opacity-50' : ''}`}
                          >
                            {task.title}
                          </span>
                        </div>

                        {task.hasSubtasks ? (
                          <span className="font-mono text-xs muted-text shrink-0">
                            {task.doneCount}/{task.totalCount}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggle('TASK', task.id, !task.done)}
                            className="px-3 py-1 rounded-xl text-xs font-semibold transition-all shrink-0"
                            style={
                              task.done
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
                            {task.done ? 'Done' : 'Mark'}
                          </button>
                        )}
                      </div>

                      {/* Subtasks */}
                      {task.hasSubtasks && (
                        <div
                          className="mt-2.5 ml-2.5 pl-4 border-l-2 space-y-2"
                          style={{ borderColor: 'var(--border-soft)' }}
                        >
                          {task.subtasks.map((sub) => (
                            <label
                              key={sub.id}
                              className="flex items-center gap-2.5 py-0.5 cursor-pointer select-none"
                            >
                              <button
                                type="button"
                                onClick={() => handleToggle('SUBTASK', sub.id, !sub.done)}
                                className="w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all active:scale-90"
                                style={
                                  sub.done
                                    ? {
                                        backgroundColor: 'var(--accent)',
                                        borderColor: 'var(--accent)',
                                        color: 'var(--accent-fg)',
                                      }
                                    : { borderColor: 'var(--border-strong)' }
                                }
                              >
                                {sub.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </button>
                              <span
                                onClick={() => handleToggle('SUBTASK', sub.id, !sub.done)}
                                className={`text-xs ${sub.done ? 'line-through opacity-50' : ''}`}
                              >
                                {sub.title}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
