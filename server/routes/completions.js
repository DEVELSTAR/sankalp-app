import { Router } from 'express';
import pool from '../config/db.js';
import { getTodayDateStr } from '../utils/habit.js';

const router = Router();

// POST /api/completions/toggle
// Body: { type: 'TASK' | 'SUBTASK', id: number, date?: 'YYYY-MM-DD', done: boolean }
router.post('/toggle', async (req, res) => {
  try {
    const userId = req.user.id;
    const type = String(req.body.type || '').toUpperCase();
    const id = Number(req.body.id);
    const done = Boolean(req.body.done);
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.date || ''))
      ? String(req.body.date)
      : getTodayDateStr();

    if (!id || (type !== 'TASK' && type !== 'SUBTASK')) {
      return res.status(400).json({ error: 'Valid type (TASK or SUBTASK) and id required.' });
    }

    if (type === 'TASK') {
      const [ownerRows] = await pool.query(
        `SELECT t.id
         FROM tasks t
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE t.id = ? AND s.user_id = ?`,
        [id, userId]
      );
      if (ownerRows.length === 0) return res.status(404).json({ error: 'Task not found.' });

      if (done) {
        await pool.query(
          'INSERT IGNORE INTO task_completions (task_id, completed_date) VALUES (?, ?)',
          [id, dateStr]
        );
      } else {
        await pool.query(
          'DELETE FROM task_completions WHERE task_id = ? AND completed_date = ?',
          [id, dateStr]
        );
      }
    } else {
      const [ownerRows] = await pool.query(
        `SELECT st.id
         FROM subtasks st
         JOIN tasks t ON t.id = st.task_id
         JOIN sankalps s ON s.id = t.sankalp_id
         WHERE st.id = ? AND s.user_id = ?`,
        [id, userId]
      );
      if (ownerRows.length === 0) return res.status(404).json({ error: 'Subtask not found.' });

      if (done) {
        await pool.query(
          'INSERT IGNORE INTO subtask_completions (subtask_id, completed_date) VALUES (?, ?)',
          [id, dateStr]
        );
      } else {
        await pool.query(
          'DELETE FROM subtask_completions WHERE subtask_id = ? AND completed_date = ?',
          [id, dateStr]
        );
      }
    }

    res.json({ type, id, date: dateStr, done });
  } catch (err) {
    console.error('[POST /api/completions/toggle]', err);
    res.status(500).json({ error: 'Failed to update completion.' });
  }
});

export default router;
