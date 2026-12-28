import { Router } from 'express';
import pool from '../config/db.js';
import { evaluateDay, getTodayDateStr, TRACKER_START_DATE } from '../utils/habit.js';

const router = Router();

// GET /api/home?date=YYYY-MM-DD
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const rawDate = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || ''))
      ? String(req.query.date)
      : getTodayDateStr();
    const dateStr = rawDate < TRACKER_START_DATE ? TRACKER_START_DATE : rawDate;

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
        `SELECT tc.task_id
         FROM task_completions tc
         JOIN tasks t ON t.id = tc.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ? AND tc.completed_date = ?`,
        [userId, dateStr]
      ),
      pool.query(
        `SELECT sc.subtask_id
         FROM subtask_completions sc
         JOIN subtasks st ON st.id = sc.subtask_id
         JOIN tasks t ON t.id = st.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE s.user_id = ? AND sc.completed_date = ?`,
        [userId, dateStr]
      ),
    ]);

    const result = evaluateDay({
      sankalps,
      tasks,
      subtasks,
      completedTaskIds: new Set(taskDoneRows.map((r) => r.task_id)),
      completedSubtaskIds: new Set(subtaskDoneRows.map((r) => r.subtask_id)),
      dateStr,
      respectCreatedAt: false,
    });

    res.json({
      date: dateStr,
      today: getTodayDateStr(),
      ...result,
    });
  } catch (err) {
    console.error('[GET /api/home]', err);
    res.status(500).json({ error: 'Failed to load daily checklist.' });
  }
});

export default router;
