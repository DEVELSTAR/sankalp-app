import { Router } from 'express';
import pool from '../config/db.js';
import { evaluateDay, getTodayDateStr } from '../utils/habit.js';

const router = Router();

// GET /api/home?date=YYYY-MM-DD
router.get('/', async (req, res) => {
  try {
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || ''))
      ? String(req.query.date)
      : getTodayDateStr();

    const [
      [categories],
      [subcategories],
      [sankalps],
      [tasks],
      [subtasks],
      [taskDoneRows],
      [subtaskDoneRows],
    ] = await Promise.all([
      pool.query('SELECT * FROM categories ORDER BY id ASC'),
      pool.query('SELECT * FROM subcategories ORDER BY id ASC'),
      pool.query('SELECT * FROM sankalps ORDER BY id ASC'),
      pool.query('SELECT * FROM tasks ORDER BY id ASC'),
      pool.query('SELECT * FROM subtasks ORDER BY id ASC'),
      pool.query('SELECT task_id FROM task_completions WHERE completed_date = ?', [dateStr]),
      pool.query('SELECT subtask_id FROM subtask_completions WHERE completed_date = ?', [dateStr]),
    ]);

    const result = evaluateDay({
      categories,
      subcategories,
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
