import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// GET /api/sankalps/overview
router.get('/overview', async (req, res) => {
  try {
    const userId = req.user.id;
    const [[sankalps], [tasks], [subtasks]] = await Promise.all([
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
    ]);

    const subtasksByTask = new Map();
    for (const st of subtasks) {
      if (!subtasksByTask.has(st.task_id)) subtasksByTask.set(st.task_id, []);
      subtasksByTask.get(st.task_id).push(st);
    }

    const tasksBySankalp = new Map();
    for (const t of tasks) {
      if (!t.sankalp_id) continue;
      const enriched = {
        ...t,
        subtasks: subtasksByTask.get(t.id) || [],
      };
      if (!tasksBySankalp.has(t.sankalp_id)) tasksBySankalp.set(t.sankalp_id, []);
      tasksBySankalp.get(t.sankalp_id).push(enriched);
    }

    const fullSankalps = sankalps.map((sk) => ({
      ...sk,
      tasks: tasksBySankalp.get(sk.id) || [],
    }));

    res.json({
      sankalps: fullSankalps,
    });
  } catch (err) {
    console.error('[GET /api/sankalps/overview]', err);
    res.status(500).json({ error: 'Failed to load sankalps overview.' });
  }
});

// GET /api/sankalps
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM sankalps WHERE user_id = ? ORDER BY id ASC',
      [req.user.id]
    );
    res.json({ sankalps: rows });
  } catch (err) {
    console.error('[GET /api/sankalps]', err);
    res.status(500).json({ error: 'Failed to load sankalps.' });
  }
});

// POST /api/sankalps
router.post('/', async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    const [result] = await pool.query(
      'INSERT INTO sankalps (user_id, title) VALUES (?, ?)',
      [req.user.id, title]
    );
    const [rows] = await pool.query('SELECT * FROM sankalps WHERE id = ?', [result.insertId]);
    res.status(201).json({ sankalp: rows[0] });
  } catch (err) {
    console.error('[POST /api/sankalps]', err);
    res.status(500).json({ error: 'Failed to create sankalp.' });
  }
});

// PATCH /api/sankalps/:id
router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query(
      'SELECT * FROM sankalps WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );
    if (existing.length === 0) return res.status(404).json({ error: 'Sankalp not found.' });

    const updates = [];
    const params = [];

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return res.status(400).json({ error: 'Title cannot be empty.' });
      updates.push('title = ?');
      params.push(title);
    }
    if (req.body.status !== undefined) {
      const nextStatus = req.body.status === 'RETIRED' ? 'RETIRED' : 'ACTIVE';
      updates.push('status = ?');
      params.push(nextStatus);
      updates.push(nextStatus === 'RETIRED' ? 'retired_at = NOW()' : 'retired_at = NULL');
    }

    if (updates.length > 0) {
      params.push(id, req.user.id);
      await pool.query(
        `UPDATE sankalps SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
        params
      );
    }

    const [rows] = await pool.query('SELECT * FROM sankalps WHERE id = ?', [id]);
    res.json({ sankalp: rows[0] });
  } catch (err) {
    console.error('[PATCH /api/sankalps/:id]', err);
    res.status(500).json({ error: 'Failed to update sankalp.' });
  }
});

// DELETE /api/sankalps/:id
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query('DELETE FROM sankalps WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/sankalps/:id]', err);
    res.status(500).json({ error: 'Failed to delete sankalp.' });
  }
});

export default router;
