import { Router } from 'express';
import pool from '../config/db.js';
import {
  evaluateDay,
  getPastDates,
  getTodayDateStr,
} from '../utils/habit.js';

const router = Router();

function avg(nums) {
  if (nums.length === 0) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

// GET /api/track?days=7|30&sankalp_id=&task_id=&subtask_id=
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const days = Number(req.query.days) === 7 ? 7 : 30;
    const filterSankalpId = req.query.sankalp_id ? Number(req.query.sankalp_id) : null;
    const filterTaskId = req.query.task_id ? Number(req.query.task_id) : null;
    const filterSubtaskId = req.query.subtask_id ? Number(req.query.subtask_id) : null;

    const todayStr = getTodayDateStr();
    const allDates = getPastDates(30, todayStr);
    const visibleDates = allDates.slice(-days);
    const yesterdayStr = allDates.length >= 2 ? allDates[allDates.length - 2] : null;
    const rangeStart = allDates[0] || todayStr;

    const [
      [sankalps],
      [tasks],
      [subtasks],
      [taskDoneRows],
      [subtaskDoneRows],
    ] = await Promise.all([
      pool.query('SELECT * FROM sankalps WHERE user_id = ? ORDER BY id ASC', [userId]),
      pool.query(
        `SELECT t.*
         FROM tasks t
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ?
         ORDER BY t.id ASC`,
        [userId]
      ),
      pool.query(
        `SELECT st.*
         FROM subtasks st
         JOIN tasks t ON t.id = st.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ?
         ORDER BY st.id ASC`,
        [userId]
      ),
      pool.query(
        `SELECT tc.task_id, tc.completed_date
         FROM task_completions tc
         JOIN tasks t ON t.id = tc.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ? AND tc.completed_date >= ? AND tc.completed_date <= ?`,
        [userId, rangeStart, todayStr]
      ),
      pool.query(
        `SELECT sc.subtask_id, sc.completed_date
         FROM subtask_completions sc
         JOIN subtasks st ON st.id = sc.subtask_id
         JOIN tasks t ON t.id = st.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ? AND sc.completed_date >= ? AND sc.completed_date <= ?`,
        [userId, rangeStart, todayStr]
      ),
    ]);

    const taskDoneByDate = new Map();
    for (const r of taskDoneRows) {
      if (!taskDoneByDate.has(r.completed_date)) taskDoneByDate.set(r.completed_date, new Set());
      taskDoneByDate.get(r.completed_date).add(r.task_id);
    }

    const subtaskDoneByDate = new Map();
    for (const r of subtaskDoneRows) {
      if (!subtaskDoneByDate.has(r.completed_date)) subtaskDoneByDate.set(r.completed_date, new Set());
      subtaskDoneByDate.get(r.completed_date).add(r.subtask_id);
    }

    // Build filter dropdown tree (active Sankalps -> active Tasks -> Subtasks)
    const activeSankalps = sankalps.filter((s) => s.status === 'ACTIVE');
    const activeTasks = tasks.filter((t) => t.status === 'ACTIVE');
    const filterOptions = activeSankalps.map((sk) => ({
      id: sk.id,
      title: sk.title,
      tasks: activeTasks
        .filter((t) => t.sankalp_id === sk.id)
        .map((t) => ({
          id: t.id,
          title: t.title,
          subtasks: subtasks
            .filter((st) => st.task_id === t.id)
            .map((st) => ({ id: st.id, title: st.title })),
        })),
    }));

    const dailySeries30 = [];
    const sankalpMatrixMap = new Map();
    const taskMatrixMap = new Map();
    const subtaskMatrixMap = new Map();

    for (const dateStr of allDates) {
      const dayResult = evaluateDay({
        sankalps,
        tasks,
        subtasks,
        completedTaskIds: taskDoneByDate.get(dateStr) || new Set(),
        completedSubtaskIds: subtaskDoneByDate.get(dateStr) || new Set(),
        dateStr,
        respectCreatedAt: true,
      });

      // Compute scoped daily series metric depending on active filter
      let scopedPercent = dayResult.summary.dayPercent;
      let scopedCompleted = dayResult.summary.completedTasks;
      let scopedTotal = dayResult.summary.totalTasks;

      if (filterSubtaskId) {
        let foundSub = null;
        for (const sk of dayResult.sankalps) {
          for (const t of sk.tasks) {
            const match = t.subtasks.find((st) => st.id === filterSubtaskId);
            if (match) {
              foundSub = match;
              break;
            }
          }
          if (foundSub) break;
        }
        scopedTotal = foundSub ? 1 : 0;
        scopedCompleted = foundSub?.done ? 1 : 0;
        scopedPercent = foundSub?.done ? 100 : 0;
      } else if (filterTaskId) {
        let foundTask = null;
        for (const sk of dayResult.sankalps) {
          const match = sk.tasks.find((t) => t.id === filterTaskId);
          if (match) {
            foundTask = match;
            break;
          }
        }
        scopedTotal = foundTask ? 1 : 0;
        scopedCompleted = foundTask?.done ? 1 : 0;
        scopedPercent = foundTask?.progress ?? 0;
      } else if (filterSankalpId) {
        const foundSk = dayResult.sankalps.find((sk) => sk.id === filterSankalpId);
        scopedTotal = foundSk ? foundSk.totalCount : 0;
        scopedCompleted = foundSk ? foundSk.doneCount : 0;
        scopedPercent = foundSk ? foundSk.progress : 0;
      }

      dailySeries30.push({
        date: dateStr,
        percent: scopedPercent,
        completedTasks: scopedCompleted,
        totalTasks: scopedTotal,
      });

      if (visibleDates.includes(dateStr)) {
        for (const sk of dayResult.sankalps) {
          if (filterSankalpId && sk.id !== filterSankalpId) continue;

          if (!sankalpMatrixMap.has(sk.id)) {
            sankalpMatrixMap.set(sk.id, {
              id: sk.id,
              title: sk.title,
              days: {},
            });
          }
          sankalpMatrixMap.get(sk.id).days[dateStr] = {
            percent: sk.progress,
            done: sk.done,
          };

          for (const t of sk.tasks) {
            if (filterTaskId && t.id !== filterTaskId) continue;

            if (!taskMatrixMap.has(t.id)) {
              taskMatrixMap.set(t.id, {
                id: t.id,
                sankalp_id: t.sankalp_id,
                title: t.title,
                hasSubtasks: t.hasSubtasks,
                days: {},
              });
            }
            taskMatrixMap.get(t.id).days[dateStr] = {
              percent: t.progress,
              done: t.done,
            };

            for (const st of t.subtasks) {
              if (filterSubtaskId && st.id !== filterSubtaskId) continue;

              if (!subtaskMatrixMap.has(st.id)) {
                subtaskMatrixMap.set(st.id, {
                  id: st.id,
                  task_id: st.task_id,
                  title: st.title,
                  days: {},
                });
              }
              subtaskMatrixMap.get(st.id).days[dateStr] = {
                percent: st.done ? 100 : 0,
                done: st.done,
              };
            }
          }
        }
      }
    }

    // Streak across active scope
    let streak = 0;
    const reversed = [...dailySeries30].reverse();
    let idx = 0;
    if (reversed[0]?.percent === 0 && reversed[1]?.percent > 0) {
      idx = 1;
    }
    while (idx < reversed.length && reversed[idx].totalTasks > 0 && reversed[idx].percent > 0) {
      streak += 1;
      idx += 1;
    }

    const yesterdayEntry = yesterdayStr
      ? dailySeries30.find((d) => d.date === yesterdayStr)
      : null;
    const todayEntry = dailySeries30.find((d) => d.date === todayStr);
    const last7 = dailySeries30.slice(-7).filter((d) => d.totalTasks > 0);
    const prev7 = dailySeries30.slice(-14, -7).filter((d) => d.totalTasks > 0);
    const last30 = dailySeries30.filter((d) => d.totalTasks > 0);

    const avg7d = avg(last7.map((d) => d.percent));
    const prev7Avg = avg(prev7.map((d) => d.percent));
    const avg30d = avg(last30.map((d) => d.percent));

    let trend = 'steady';
    if (prev7.length > 0) {
      if (avg7d - prev7Avg >= 5) trend = 'up';
      else if (prev7Avg - avg7d >= 5) trend = 'down';
    }

    const matrix = Array.from(sankalpMatrixMap.values())
      .map((sk) => {
        const skTasks = Array.from(taskMatrixMap.values())
          .filter((t) => t.sankalp_id === sk.id)
          .map((t) => {
            const tSubs = Array.from(subtaskMatrixMap.values())
              .filter((st) => st.task_id === t.id)
              .map((st) => ({
                ...st,
                avgPercent: avg(Object.values(st.days).map((d) => d.percent)),
              }));
            return {
              ...t,
              avgPercent: avg(Object.values(t.days).map((d) => d.percent)),
              subtasks: tSubs,
            };
          })
          .filter((t) => !filterSubtaskId || t.subtasks.length > 0);

        if ((filterTaskId || filterSubtaskId) && skTasks.length === 0) return null;

        const skVals = Object.values(sk.days).map((d) => d.percent);
        return {
          ...sk,
          avgPercent: avg(skVals),
          tasks: skTasks,
        };
      })
      .filter(Boolean);

    res.json({
      days,
      today: todayStr,
      yesterday: yesterdayStr,
      dates: visibleDates,
      filterOptions,
      summary: {
        todayPercent: todayEntry?.percent ?? 0,
        yesterdayPercent: yesterdayEntry ? yesterdayEntry.percent : null,
        avg7d,
        avg30d,
        streak,
        trend,
      },
      dailySeries: dailySeries30.slice(-days),
      matrix,
    });
  } catch (err) {
    console.error('[GET /api/track]', err);
    res.status(500).json({ error: 'Failed to load progress.' });
  }
});

export default router;
