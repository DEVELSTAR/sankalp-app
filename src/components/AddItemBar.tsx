import React, { useState } from 'react';
import { Calendar, Clock, Flame, Plus } from 'lucide-react';
import {
  addMonthsDateStr,
  diffDaysInclusive,
  getTodayStr,
  shiftDateStr,
} from '../lib/date';

interface AddItemBarProps {
  onCreateSankalp: (payload: {
    title: string;
    start_date: string;
    end_date: string;
  }) => Promise<void>;
  afterAdd?: React.ReactNode;
}

const PRESETS = [
  { label: '10d', days: 10 },
  { label: '21d', days: 21 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
];

export default function AddItemBar({
  onCreateSankalp,
  afterAdd,
}: AddItemBarProps) {
  const defaultStart = getTodayStr();
  const defaultEnd = addMonthsDateStr(defaultStart, 6);

  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [durationInput, setDurationInput] = useState(
    String(diffDaysInclusive(defaultStart, defaultEnd))
  );
  const [isSixMonths, setIsSixMonths] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function applyPresetDays(days: number) {
    const nextEnd = shiftDateStr(startDate, days - 1);
    setEndDate(nextEnd);
    setDurationInput(String(days));
    setIsSixMonths(false);
    if (error) setError('');
  }

  function applySixMonths(baseStart = startDate) {
    const nextEnd = addMonthsDateStr(baseStart, 6);
    setEndDate(nextEnd);
    setDurationInput(String(diffDaysInclusive(baseStart, nextEnd)));
    setIsSixMonths(true);
    if (error) setError('');
  }

  function handleStartDateChange(nextStart: string) {
    if (!nextStart) return;
    setStartDate(nextStart);
    if (isSixMonths) {
      applySixMonths(nextStart);
      return;
    }
    const parsedDays = Math.max(1, parseInt(durationInput, 10) || 1);
    const nextEnd = shiftDateStr(nextStart, parsedDays - 1);
    setEndDate(nextEnd);
    setDurationInput(String(parsedDays));
    if (error) setError('');
  }

  function handleEndDateChange(nextEnd: string) {
    if (!nextEnd) return;
    setEndDate(nextEnd);
    setIsSixMonths(false);
    if (nextEnd >= startDate) {
      setDurationInput(String(diffDaysInclusive(startDate, nextEnd)));
      if (error) setError('');
    }
  }

  function handleDurationChange(raw: string) {
    setDurationInput(raw);
    setIsSixMonths(false);
    const num = parseInt(raw, 10);
    if (Number.isFinite(num) && num >= 1) {
      setEndDate(shiftDateStr(startDate, num - 1));
      if (error) setError('');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a title');
      return;
    }
    if (endDate < startDate) {
      setError('End date must be on or after start date');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onCreateSankalp({
        title: title.trim(),
        start_date: startDate,
        end_date: endDate,
      });
      setTitle('');
      const resetStart = getTodayStr();
      setStartDate(resetStart);
      applySixMonths(resetStart);
    } catch (err: any) {
      setError(err.message || 'Could not add');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="surface-panel p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <span className="accent-pill">
            <Flame className="w-3 h-3" />
            <span>Commitments</span>
          </span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Sankalps &amp; Tasks
          </h1>
        </div>
        {afterAdd && <div className="flex flex-wrap items-center gap-2.5">{afterAdd}</div>}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 pt-3 border-t"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="Create a new Sankalp (e.g., Morning Mastery, 10-Day Sprint)..."
            className="soft-input flex-1 min-w-[220px] h-10 px-4 text-sm"
          />

          <button
            type="submit"
            disabled={saving}
            className="accent-btn h-10 px-5 text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Adding...' : 'Add Sankalp'}</span>
          </button>
        </div>

        {/* Duration & Start/End Date Controls */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 font-semibold muted-text mr-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Duration:</span>
            </span>

            {PRESETS.map((p) => {
              const active = !isSixMonths && Number(durationInput) === p.days;
              return (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => applyPresetDays(p.days)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-fg)',
                        }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-soft)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  {p.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => applySixMonths(startDate)}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all"
              style={
                isSixMonths
                  ? {
                      backgroundColor: 'var(--accent)',
                      borderColor: 'var(--accent)',
                      color: 'var(--accent-fg)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-soft)',
                      color: 'var(--text-muted)',
                    }
              }
            >
              6 months
            </button>

            <div className="inline-flex items-center gap-1 ml-1">
              <input
                type="number"
                min={1}
                max={3650}
                value={durationInput}
                onChange={(e) => handleDurationChange(e.target.value)}
                aria-label="Duration in days"
                className="soft-input w-20 h-8 px-2.5 text-xs font-mono"
              />
              <span className="muted-text">days</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <label className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 muted-text" />
              <span className="muted-text font-medium">Start:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="soft-input h-8 px-2.5 text-xs font-mono"
              />
            </label>

            <label className="inline-flex items-center gap-1.5">
              <span className="muted-text font-medium">End:</span>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className="soft-input h-8 px-2.5 text-xs font-mono"
              />
            </label>
          </div>
        </div>

        {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
      </form>
    </div>
  );
}
