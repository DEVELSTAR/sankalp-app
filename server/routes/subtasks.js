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

    await pool.query('UPDATE subtasks SET title = ? WHERE id = ?', [title, id]);
    const [rows] = await pool.query('SELECT * FROM subtasks WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Subtask not found.' });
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
    await pool.query('DELETE FROM subtasks WHERE id = ?', [id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/subtasks/:id]', err);
    res.status(500).json({ error: 'Failed to delete subtask.' });
  }
});

export default router;
