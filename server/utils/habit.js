export function getTodayDateStr() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getPastDates(days, endDateStr) {
  const [y, m, d] = endDateStr.split('-').map(Number);
  const endUtc = Date.UTC(y, m - 1, d);
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(endUtc - i * 86400000);
    result.push(dt.toISOString().slice(0, 10));
  }
  return result;
}

export function toDateOnly(value) {
  if (!value) return null;
  return String(value).slice(0, 10);
}

/**
 * Evaluates active Sankalps, Tasks, and Subtasks for a specific dateStr
 * using task_completions and subtask_completions sets.
 */
export function evaluateDay({
  categories,
  subcategories,
  sankalps,
  tasks,
  subtasks,
  completedTaskIds,
  completedSubtaskIds,
  dateStr,
  respectCreatedAt = false,
}) {
  const categoryMap = new Map(categories.map((c) => [c.id, c.title]));
  const subcategoryMap = new Map(subcategories.map((s) => [s.id, s.title]));

  const subtasksByTask = new Map();
  for (const st of subtasks) {
    if (!subtasksByTask.has(st.task_id)) subtasksByTask.set(st.task_id, []);
    subtasksByTask.get(st.task_id).push(st);
  }

  const tasksBySankalp = new Map();
  let totalTasksCount = 0;
  let completedTasksCount = 0;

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

    totalTasksCount += 1;
    if (done) completedTasksCount += 1;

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
  for (const sk of sankalps) {
    if (sk.status !== 'ACTIVE') continue;

    const childTasks = tasksBySankalp.get(sk.id) || [];
    if (respectCreatedAt && childTasks.length === 0) {
      const created = toDateOnly(sk.created_at);
      if (created && dateStr < created) continue;
    }

    const skDoneCount = childTasks.filter((t) => t.done).length;
    const progress =
      childTasks.length > 0
        ? Math.round(
            childTasks.reduce((sum, t) => sum + t.progress, 0) / childTasks.length
          )
        : 0;

    evaluatedSankalps.push({
      id: sk.id,
      category_id: sk.category_id,
      subcategory_id: sk.subcategory_id,
      category_title: sk.category_id ? categoryMap.get(sk.category_id) || null : null,
      subcategory_title: sk.subcategory_id ? subcategoryMap.get(sk.subcategory_id) || null : null,
      title: sk.title,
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
