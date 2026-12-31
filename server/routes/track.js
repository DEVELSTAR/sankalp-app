import { Router } from 'express';
import pool from '../config/db.js';
import {
  diffDaysInclusive,
  evaluateDay,
  getDateRange,
  getTodayDateStr,
  toDateOnly,
  TRACKER_START_DATE,
} from '../utils/habit.js';

const router = Router();

function avg(nums) {
  if (nums.length === 0) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

// GET /api/track?days=7|30
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const days = Number(req.query.days) === 7 ? 7 : 30;
    const todayStr = getTodayDateStr();

    const [[sankalps], [tasks], [subtasks]] = await Promise.all([
      pool.query(
        'SELECT * FROM sankalps WHERE user_id = ? AND status = ? ORDER BY id ASC',
        [userId, 'ACTIVE']
      ),
      pool.query(
        `SELECT t.*
         FROM tasks t
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ? AND s.status = 'ACTIVE' AND t.status = 'ACTIVE'
         ORDER BY t.id ASC`,
        [userId]
      ),
      pool.query(
        `SELECT st.*
         FROM subtasks st
         JOIN tasks t ON t.id = st.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ? AND s.status = 'ACTIVE' AND t.status = 'ACTIVE'
         ORDER BY st.id ASC`,
        [userId]
      ),
    ]);

    const activeStarts = sankalps
      .map((sk) => toDateOnly(sk.start_date) || TRACKER_START_DATE)
      .map((d) => (d > TRACKER_START_DATE ? d : TRACKER_START_DATE));
    const minRangeStart =
      activeStarts.length > 0
        ? activeStarts.reduce((min, d) => (d < min ? d : min), activeStarts[0])
        : todayStr;

    const [[taskDoneRows], [subtaskDoneRows]] = await Promise.all([
      pool.query(
        `SELECT tc.task_id, tc.completed_date
         FROM task_completions tc
         JOIN tasks t ON t.id = tc.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ? AND tc.completed_date >= ? AND tc.completed_date <= ?`,
        [userId, minRangeStart, todayStr]
      ),
      pool.query(
        `SELECT sc.subtask_id, sc.completed_date
         FROM subtask_completions sc
         JOIN subtasks st ON st.id = sc.subtask_id
         JOIN tasks t ON t.id = st.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ? AND sc.completed_date >= ? AND sc.completed_date <= ?`,
        [userId, minRangeStart, todayStr]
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

    const trackers = sankalps.map((sk) => {
      const skStart = toDateOnly(sk.start_date) || TRACKER_START_DATE;
      const skEnd = toDateOnly(sk.end_date) || todayStr;
      const totalDays = Math.max(1, diffDaysInclusive(skStart, skEnd));

      const phase =
        todayStr < skStart ? 'UPCOMING' : todayStr > skEnd ? 'COMPLETED' : 'ACTIVE';

      const effectiveStart = skStart > TRACKER_START_DATE ? skStart : TRACKER_START_DATE;
      const effectiveEnd = skEnd < todayStr ? skEnd : todayStr;
      const allSankalpDates = getDateRange(effectiveStart, effectiveEnd);
      const visibleDates = allSankalpDates.slice(-days);

      const skTasks = tasks.filter((t) => t.sankalp_id === sk.id);
      const skTaskIds = new Set(skTasks.map((t) => t.id));
      const skSubtasks = subtasks.filter((st) => skTaskIds.has(st.task_id));

      const dailySeriesAll = [];
      const taskMatrixMap = new Map();
      const subtaskMatrixMap = new Map();

      for (const t of skTasks) {
        taskMatrixMap.set(t.id, {
          id: t.id,
          sankalp_id: t.sankalp_id,
          title: t.title,
          hasSubtasks: skSubtasks.some((st) => st.task_id === t.id),
          days: {},
        });
      }
      for (const st of skSubtasks) {
        subtaskMatrixMap.set(st.id, {
          id: st.id,
          task_id: st.task_id,
          title: st.title,
          days: {},
        });
      }

      for (const dateStr of allSankalpDates) {
        const dayResult = evaluateDay({
          sankalps: [sk],
          tasks: skTasks,
          subtasks: skSubtasks,
          completedTaskIds: taskDoneByDate.get(dateStr) || new Set(),
          completedSubtaskIds: subtaskDoneByDate.get(dateStr) || new Set(),
          dateStr,
          respectCreatedAt: true,
        });

        const evaluatedSk = dayResult.sankalps[0];
        const percent = evaluatedSk ? evaluatedSk.progress : 0;
        const completedTasks = evaluatedSk ? evaluatedSk.doneCount : 0;
        const totalTasks = evaluatedSk ? evaluatedSk.totalCount : 0;

        dailySeriesAll.push({
          date: dateStr,
          percent,
          completedTasks,
          totalTasks,
        });

        if (visibleDates.includes(dateStr) && evaluatedSk) {
          for (const t of evaluatedSk.tasks) {
            if (!taskMatrixMap.has(t.id)) continue;
            taskMatrixMap.get(t.id).days[dateStr] = {
              percent: t.progress,
              done: t.done,
            };

            for (const st of t.subtasks) {
              if (!subtaskMatrixMap.has(st.id)) continue;
              subtaskMatrixMap.get(st.id).days[dateStr] = {
                percent: st.done ? 100 : 0,
                done: st.done,
              };
            }
          }
        }
      }

      // Streak within this Sankalp's tracked window
      let streak = 0;
      const reversed = [...dailySeriesAll].reverse();
      let idx = 0;
      if (reversed[0]?.percent === 0 && reversed[1]?.percent > 0) {
        idx = 1;
      }
      while (idx < reversed.length && reversed[idx].totalTasks > 0 && reversed[idx].percent > 0) {
        streak += 1;
        idx += 1;
      }

      const validDaysAll = dailySeriesAll.filter((d) => d.totalTasks > 0);
      const last7 = dailySeriesAll.slice(-7).filter((d) => d.totalTasks > 0);
      const prev7 = dailySeriesAll.slice(-14, -7).filter((d) => d.totalTasks > 0);
      const last30 = dailySeriesAll.slice(-30).filter((d) => d.totalTasks > 0);

      const todayEntry = dailySeriesAll.find((d) => d.date === todayStr);
      const yesterdayStr =
        allSankalpDates.length >= 2 ? allSankalpDates[allSankalpDates.length - 2] : null;
      const yesterdayEntry = yesterdayStr
        ? dailySeriesAll.find((d) => d.date === yesterdayStr)
        : null;

      const avg7d = avg(last7.map((d) => d.percent));
      const prev7Avg = avg(prev7.map((d) => d.percent));
      const avg30d = avg(last30.map((d) => d.percent));
      const overallAvg = avg(validDaysAll.map((d) => d.percent));

      let trend = 'steady';
      if (prev7.length > 0) {
        if (avg7d - prev7Avg >= 5) trend = 'up';
        else if (prev7Avg - avg7d >= 5) trend = 'down';
      }

      const taskRows = Array.from(taskMatrixMap.values()).map((t) => {
        const subRows = Array.from(subtaskMatrixMap.values())
          .filter((st) => st.task_id === t.id)
          .map((st) => ({
            ...st,
            avgPercent: avg(Object.values(st.days).map((d) => d.percent)),
          }));
        return {
          ...t,
          avgPercent: avg(Object.values(t.days).map((d) => d.percent)),
          subtasks: subRows,
        };
      });

      const visibleSeries = dailySeriesAll.slice(-days);
      const sankalpDaysMap = {};
      for (const pt of visibleSeries) {
        sankalpDaysMap[pt.date] = {
          percent: pt.percent,
          done: pt.totalTasks > 0 && pt.percent === 100,
        };
      }

      return {
        id: sk.id,
        title: sk.title,
        start_date: skStart,
        end_date: skEnd,
        totalDays,
        daysElapsed: allSankalpDates.length,
        phase,
        dates: visibleDates,
        summary: {
          todayPercent: todayEntry ? todayEntry.percent : null,
          yesterdayPercent: yesterdayEntry ? yesterdayEntry.percent : null,
          avg7d,
          avg30d,
          overallAvg,
          streak,
          trend,
        },
        dailySeries: visibleSeries,
        sankalpDays: sankalpDaysMap,
        tasks: taskRows,
      };
    });

    res.json({
      days,
      today: todayStr,
      sankalps: trackers,
    });
  } catch (err) {
    console.error('[GET /api/track]', err);
    res.status(500).json({ error: 'Failed to load progress.' });
  }
});

export default router;
