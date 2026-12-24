import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// GET /api/sankalps/overview
router.get('/overview', async (req, res) => {
  try {
    const [
      [categories],
      [subcategories],
      [sankalps],
      [tasks],
      [subtasks],
    ] = await Promise.all([
      pool.query('SELECT * FROM categories ORDER BY id ASC'),
      pool.query('SELECT * FROM subcategories ORDER BY id ASC'),
      pool.query('SELECT * FROM sankalps ORDER BY id ASC'),
      pool.query('SELECT * FROM tasks ORDER BY id ASC'),
      pool.query('SELECT * FROM subtasks ORDER BY id ASC'),
    ]);

    const categoryMap = new Map(categories.map((c) => [c.id, c.title]));
    const subcategoryMap = new Map(subcategories.map((s) => [s.id, s.title]));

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
      category_title: sk.category_id ? categoryMap.get(sk.category_id) || null : null,
      subcategory_title: sk.subcategory_id ? subcategoryMap.get(sk.subcategory_id) || null : null,
      tasks: tasksBySankalp.get(sk.id) || [],
    }));

    res.json({
      categories,
      subcategories,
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
    const [rows] = await pool.query(`
      SELECT s.*, c.title AS category_title, sc.title AS subcategory_title
      FROM sankalps s
      LEFT JOIN categories c ON c.id = s.category_id
      LEFT JOIN subcategories sc ON sc.id = s.subcategory_id
      ORDER BY s.id ASC
    `);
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

    const categoryId = req.body.category_id ? Number(req.body.category_id) : null;
    const subcategoryId = req.body.subcategory_id ? Number(req.body.subcategory_id) : null;

    const [result] = await pool.query(
      'INSERT INTO sankalps (category_id, subcategory_id, title) VALUES (?, ?, ?)',
      [categoryId, subcategoryId, title]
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
    const [existing] = await pool.query('SELECT * FROM sankalps WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Sankalp not found.' });

    const updates = [];
    const params = [];

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return res.status(400).json({ error: 'Title cannot be empty.' });
      updates.push('title = ?');
      params.push(title);
    }
    if (req.body.category_id !== undefined) {
      updates.push('category_id = ?');
      params.push(req.body.category_id ? Number(req.body.category_id) : null);
    }
    if (req.body.subcategory_id !== undefined) {
      updates.push('subcategory_id = ?');
      params.push(req.body.subcategory_id ? Number(req.body.subcategory_id) : null);
    }
    if (req.body.status !== undefined) {
      const nextStatus = req.body.status === 'RETIRED' ? 'RETIRED' : 'ACTIVE';
      updates.push('status = ?');
      params.push(nextStatus);
      updates.push(nextStatus === 'RETIRED' ? 'retired_at = NOW()' : 'retired_at = NULL');
    }

    if (updates.length > 0) {
      params.push(id);
      await pool.query(`UPDATE sankalps SET ${updates.join(', ')} WHERE id = ?`, params);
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
    await pool.query('DELETE FROM sankalps WHERE id = ?', [id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/sankalps/:id]', err);
    res.status(500).json({ error: 'Failed to delete sankalp.' });
  }
});

export default router;
