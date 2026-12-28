import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// GET /api/tasks
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, s.title AS sankalp_title
       FROM tasks t
       JOIN sankalps s ON s.id = t.sankalp_id
       WHERE s.user_id = ?
       ORDER BY t.id ASC`,
      [req.user.id]
    );
    res.json({ tasks: rows });
  } catch (err) {
    console.error('[GET /api/tasks]', err);
    res.status(500).json({ error: 'Failed to load tasks.' });
  }
});

// POST /api/tasks
router.post('/', async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    const sankalpId = Number(req.body.sankalp_id);
    if (!sankalpId) return res.status(400).json({ error: 'sankalp_id is required.' });

    const [ownerRows] = await pool.query(
      'SELECT id FROM sankalps WHERE id = ? AND user_id = ?',
      [sankalpId, req.user.id]
    );
    if (ownerRows.length === 0) return res.status(404).json({ error: 'Sankalp not found.' });

    const [result] = await pool.query(
      'INSERT INTO tasks (sankalp_id, title) VALUES (?, ?)',
      [sankalpId, title]
    );
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [result.insertId]);
    res.status(201).json({ task: rows[0] });
  } catch (err) {
    console.error('[POST /api/tasks]', err);
    res.status(500).json({ error: 'Failed to create task.' });
  }
});

// PATCH /api/tasks/:id
router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query(
      `SELECT t.*
       FROM tasks t
       JOIN sankalps s ON s.id = t.sankalp_id
       WHERE t.id = ? AND s.user_id = ?`,
      [id, req.user.id]
    );
    if (existing.length === 0) return res.status(404).json({ error: 'Task not found.' });

    const updates = [];
    const params = [];

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return res.status(400).json({ error: 'Title cannot be empty.' });
      updates.push('title = ?');
      params.push(title);
    }
    if (req.body.sankalp_id !== undefined) {
      const nextSankalpId = Number(req.body.sankalp_id);
      if (!nextSankalpId) return res.status(400).json({ error: 'sankalp_id cannot be empty.' });
      const [ownerRows] = await pool.query(
        'SELECT id FROM sankalps WHERE id = ? AND user_id = ?',
        [nextSankalpId, req.user.id]
      );
      if (ownerRows.length === 0) return res.status(404).json({ error: 'Target Sankalp not found.' });
      updates.push('sankalp_id = ?');
      params.push(nextSankalpId);
    }
    if (req.body.status !== undefined) {
      const nextStatus = req.body.status === 'RETIRED' ? 'RETIRED' : 'ACTIVE';
      updates.push('status = ?');
      params.push(nextStatus);
      updates.push(nextStatus === 'RETIRED' ? 'retired_at = NOW()' : 'retired_at = NULL');
    }

    if (updates.length > 0) {
      params.push(id);
      await pool.query(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
    res.json({ task: rows[0] });
  } catch (err) {
    console.error('[PATCH /api/tasks/:id]', err);
    res.status(500).json({ error: 'Failed to update task.' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query(
      `DELETE t FROM tasks t
       JOIN sankalps s ON s.id = t.sankalp_id
       WHERE t.id = ? AND s.user_id = ?`,
      [id, req.user.id]
    );
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/tasks/:id]', err);
    res.status(500).json({ error: 'Failed to delete task.' });
  }
});

export default router;
