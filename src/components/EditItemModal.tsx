import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SankalpRecord } from '../types';
import {
  addMonthsDateStr,
  diffDaysInclusive,
  getTodayStr,
  shiftDateStr,
} from '../lib/date';

export type EditingTarget =
  | {
      type: 'SANKALP';
      item: {
        id: number;
        title: string;
        start_date: string;
        end_date: string;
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
  activeSankalps: SankalpRecord[];
  onClose: () => void;
  onSaveSankalp: (
    id: number,
    payload: { title: string; start_date: string; end_date: string }
  ) => Promise<void>;
  onSaveTask: (
    id: number,
    payload: {
      title: string;
      sankalp_id: number;
    }
  ) => Promise<void>;
}

const PRESET_DAYS = [10, 21, 30, 90];

export default function EditItemModal({
  target,
  activeSankalps,
  onClose,
  onSaveSankalp,
  onSaveTask,
}: EditItemModalProps) {
  const [title, setTitle] = useState('');
  const [sankalpId, setSankalpId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [durationInput, setDurationInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!target) return;
    setTitle(target.item.title);
    setError('');
    if (target.type === 'TASK') {
      setSankalpId(String(target.item.sankalp_id));
    } else {
      const s = target.item.start_date ? String(target.item.start_date).slice(0, 10) : getTodayStr();
      const e = target.item.end_date
        ? String(target.item.end_date).slice(0, 10)
        : addMonthsDateStr(s, 6);
      setStartDate(s);
      setEndDate(e);
      setDurationInput(String(Math.max(1, diffDaysInclusive(s, e))));
    }
  }, [target]);

  if (!target) return null;

  function handleStartChange(nextStart: string) {
    if (!nextStart) return;
    setStartDate(nextStart);
    const days = Math.max(1, parseInt(durationInput, 10) || 1);
    setEndDate(shiftDateStr(nextStart, days - 1));
    setError('');
  }

  function handleEndChange(nextEnd: string) {
    if (!nextEnd) return;
    setEndDate(nextEnd);
    if (nextEnd >= startDate) {
      setDurationInput(String(diffDaysInclusive(startDate, nextEnd)));
      setError('');
    }
  }

  function handleDurationChange(raw: string) {
    setDurationInput(raw);
    const days = parseInt(raw, 10);
    if (Number.isFinite(days) && days >= 1) {
      setEndDate(shiftDateStr(startDate, days - 1));
      setError('');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!target || !title.trim()) return;

    if (target.type === 'SANKALP' && endDate < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    setSaving(true);
    try {
      if (target.type === 'SANKALP') {
        await onSaveSankalp(target.item.id, {
          title: title.trim(),
          start_date: startDate,
          end_date: endDate,
        });
      } else {
        await onSaveTask(target.item.id, {
          title: title.trim(),
          sankalp_id: Number(sankalpId),
        });
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not save');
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

        <form onSubmit={handleSubmit} className="space-y-3.5">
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

          {target.type === 'SANKALP' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {PRESET_DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDurationChange(String(d))}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold border"
                    style={
                      Number(durationInput) === d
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
                    {d}d
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const nextEnd = addMonthsDateStr(startDate, 6);
                    setEndDate(nextEnd);
                    setDurationInput(String(diffDaysInclusive(startDate, nextEnd)));
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold border"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-soft)',
                    color: 'var(--text-muted)',
                  }}
                >
                  6m
                </button>
                <div className="inline-flex items-center gap-1 ml-auto">
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={durationInput}
                    onChange={(e) => handleDurationChange(e.target.value)}
                    className="soft-input w-20 px-2.5 py-1 text-xs font-mono"
                  />
                  <span className="text-xs muted-text">days</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs muted-text mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => handleStartChange(e.target.value)}
                    className="soft-input w-full px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs muted-text mb-1">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => handleEndChange(e.target.value)}
                    className="soft-input w-full px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          ) : (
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
          )}

          {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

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
