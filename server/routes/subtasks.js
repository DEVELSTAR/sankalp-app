import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// POST /api/subtasks
router.post('/', async (req, res) => {
  try {
    const taskId = Number(req.body.task_id);
    const title = String(req.body.title || '').trim();
    if (!taskId) return res.status(400).json({ error: 'task_id is required.' });
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    const [ownerRows] = await pool.query(
      `SELECT t.id
       FROM tasks t
       JOIN sankalps s ON s.id = t.sankalp_id
       WHERE t.id = ? AND s.user_id = ?`,
      [taskId, req.user.id]
    );
    if (ownerRows.length === 0) return res.status(404).json({ error: 'Task not found.' });

    const [result] = await pool.query(
      'INSERT INTO subtasks (task_id, title) VALUES (?, ?)',
      [taskId, title]
    );
    const [rows] = await pool.query('SELECT * FROM subtasks WHERE id = ?', [result.insertId]);
    res.status(201).json({ subtask: rows[0] });
  } catch (err) {
    console.error('[POST /api/subtasks]', err);
    res.status(500).json({ error: 'Failed to create subtask.' });
  }
});

// PATCH /api/subtasks/:id
router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    const [result] = await pool.query(
      `UPDATE subtasks st
       JOIN tasks t ON t.id = st.task_id
       JOIN sankalps s ON s.id = t.sankalp_id
       SET st.title = ?
       WHERE st.id = ? AND s.user_id = ?`,
      [title, id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Subtask not found.' });

    const [rows] = await pool.query('SELECT * FROM subtasks WHERE id = ?', [id]);
    res.json({ subtask: rows[0] });
  } catch (err) {
    console.error('[PATCH /api/subtasks/:id]', err);
    res.status(500).json({ error: 'Failed to update subtask.' });
  }
});

// DELETE /api/subtasks/:id
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query(
      `DELETE st FROM subtasks st
       JOIN tasks t ON t.id = st.task_id
       JOIN sankalps s ON s.id = t.sankalp_id
       WHERE st.id = ? AND s.user_id = ?`,
      [id, req.user.id]
    );
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/subtasks/:id]', err);
    res.status(500).json({ error: 'Failed to delete subtask.' });
  }
});

export default router;
