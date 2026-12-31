export const TRACKER_START_DATE = '2026-12-28';

export function getTodayDateStr() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDaysDateStr(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d) + deltaDays * 86400000);
  return dt.toISOString().slice(0, 10);
}

export function addMonthsDateStr(dateStr, months) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetMonthIndex = m - 1 + months;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, lastDayOfTargetMonth);
  return new Date(Date.UTC(targetYear, normalizedMonth, clampedDay)).toISOString().slice(0, 10);
}

export function diffDaysInclusive(startDateStr, endDateStr) {
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  return Math.floor((endMs - startMs) / 86400000) + 1;
}

export function getDateRange(startDateStr, endDateStr) {
  if (!startDateStr || !endDateStr || startDateStr > endDateStr) return [];
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  const result = [];
  for (let ms = startMs; ms <= endMs; ms += 86400000) {
    result.push(new Date(ms).toISOString().slice(0, 10));
  }
  return result;
}

export function getPastDates(days, endDateStr, minDateStr = TRACKER_START_DATE) {
  const [y, m, d] = endDateStr.split('-').map(Number);
  const endUtc = Date.UTC(y, m - 1, d);
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(endUtc - i * 86400000);
    const iso = dt.toISOString().slice(0, 10);
    if (!minDateStr || iso >= minDateStr) {
      result.push(iso);
    }
  }
  return result;
}

export function toDateOnly(value) {
  if (!value) return null;
  return String(value).slice(0, 10);
}

/**
 * Evaluates active Sankalps (within their start_date..end_date window),
 * Tasks, and Subtasks for a specific dateStr.
 */
export function evaluateDay({
  sankalps,
  tasks,
  subtasks,
  completedTaskIds,
  completedSubtaskIds,
  dateStr,
  respectCreatedAt = false,
}) {
  const subtasksByTask = new Map();
  for (const st of subtasks) {
    if (!subtasksByTask.has(st.task_id)) subtasksByTask.set(st.task_id, []);
    subtasksByTask.get(st.task_id).push(st);
  }

  const tasksBySankalp = new Map();
  for (const t of tasks) {
    if (t.status !== 'ACTIVE') continue;

    const childSubs = subtasksByTask.get(t.id) || [];
    const anySubDone = childSubs.some((st) => completedSubtaskIds.has(st.id));
    const taskDirectlyDone = completedTaskIds.has(t.id);

    if (respectCreatedAt && !taskDirectlyDone && !anySubDone) {
      const created = toDateOnly(t.created_at);
      if (created && dateStr < created) continue;
    }

    const evaluatedSubs = childSubs.map((st) => ({
      id: st.id,
      task_id: st.task_id,
      title: st.title,
      done: completedSubtaskIds.has(st.id),
    }));

    const hasSubtasks = evaluatedSubs.length > 0;
    const subDoneCount = evaluatedSubs.filter((s) => s.done).length;
    const done = hasSubtasks
      ? subDoneCount === evaluatedSubs.length
      : taskDirectlyDone;
    const progress = hasSubtasks
      ? Math.round((subDoneCount / evaluatedSubs.length) * 100)
      : done
        ? 100
        : 0;

    if (!tasksBySankalp.has(t.sankalp_id)) tasksBySankalp.set(t.sankalp_id, []);
    tasksBySankalp.get(t.sankalp_id).push({
      id: t.id,
      sankalp_id: t.sankalp_id,
      title: t.title,
      hasSubtasks,
      done,
      progress,
      doneCount: hasSubtasks ? subDoneCount : done ? 1 : 0,
      totalCount: hasSubtasks ? evaluatedSubs.length : 1,
      subtasks: evaluatedSubs,
    });
  }

  const evaluatedSankalps = [];
  let totalTasksCount = 0;
  let completedTasksCount = 0;

  for (const sk of sankalps) {
    if (sk.status !== 'ACTIVE') continue;

    const startDate = toDateOnly(sk.start_date);
    const endDate = toDateOnly(sk.end_date);
    if (startDate && dateStr < startDate) continue;
    if (endDate && dateStr > endDate) continue;

    const childTasks = tasksBySankalp.get(sk.id) || [];
    if (respectCreatedAt && childTasks.length === 0) {
      const created = toDateOnly(sk.created_at);
      if (created && dateStr < created) continue;
    }

    const skDoneCount = childTasks.filter((t) => t.done).length;
    totalTasksCount += childTasks.length;
    completedTasksCount += skDoneCount;

    const progress =
      childTasks.length > 0
        ? Math.round(
            childTasks.reduce((sum, t) => sum + t.progress, 0) / childTasks.length
          )
        : 0;

    evaluatedSankalps.push({
      id: sk.id,
      title: sk.title,
      start_date: startDate,
      end_date: endDate,
      progress,
      doneCount: skDoneCount,
      totalCount: childTasks.length,
      done: childTasks.length > 0 && skDoneCount === childTasks.length,
      tasks: childTasks,
    });
  }

  const dayPercent =
    totalTasksCount > 0
      ? Math.round(
          evaluatedSankalps.reduce(
            (sum, sk) => sum + sk.tasks.reduce((ts, t) => ts + t.progress, 0),
            0
          ) / totalTasksCount
        )
      : 0;

  return {
    sankalps: evaluatedSankalps,
    summary: {
      dayPercent,
      completedTasks: completedTasksCount,
      totalTasks: totalTasksCount,
    },
  };
}
