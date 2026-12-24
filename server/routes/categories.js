import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// GET /api/categories
router.get('/', async (req, res) => {
  try {
    const [categories] = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    const [subcategories] = await pool.query('SELECT * FROM subcategories ORDER BY id ASC');

    res.json({ categories, subcategories });
  } catch (err) {
    console.error('[GET /api/categories]', err);
    res.status(500).json({ error: 'Failed to load categories.' });
  }
});

// POST /api/categories
router.post('/', async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    const [result] = await pool.query('INSERT INTO categories (title) VALUES (?)', [title]);
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json({ category: rows[0] });
  } catch (err) {
    console.error('[POST /api/categories]', err);
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

// PATCH /api/categories/:id
router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    await pool.query('UPDATE categories SET title = ? WHERE id = ?', [title, id]);
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Category not found.' });
    res.json({ category: rows[0] });
  } catch (err) {
    console.error('[PATCH /api/categories/:id]', err);
    res.status(500).json({ error: 'Failed to update category.' });
  }
});

// DELETE /api/categories/:id
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM categories WHERE id = ?', [Number(req.params.id)]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/categories/:id]', err);
    res.status(500).json({ error: 'Failed to delete category.' });
  }
});

// POST /api/categories/:id/subcategories
router.post('/:id/subcategories', async (req, res) => {
  try {
    const categoryId = Number(req.params.id);
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    const [result] = await pool.query(
      'INSERT INTO subcategories (category_id, title) VALUES (?, ?)',
      [categoryId, title]
    );
    const [rows] = await pool.query('SELECT * FROM subcategories WHERE id = ?', [result.insertId]);
    res.status(201).json({ subcategory: rows[0] });
  } catch (err) {
    console.error('[POST /api/categories/:id/subcategories]', err);
    res.status(500).json({ error: 'Failed to create subcategory.' });
  }
});

// PATCH /api/categories/subcategories/:subId
router.patch('/subcategories/:subId', async (req, res) => {
  try {
    const subId = Number(req.params.subId);
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    await pool.query('UPDATE subcategories SET title = ? WHERE id = ?', [title, subId]);
    const [rows] = await pool.query('SELECT * FROM subcategories WHERE id = ?', [subId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Subcategory not found.' });
    res.json({ subcategory: rows[0] });
  } catch (err) {
    console.error('[PATCH /api/categories/subcategories/:subId]', err);
    res.status(500).json({ error: 'Failed to update subcategory.' });
  }
});

// DELETE /api/categories/subcategories/:subId
router.delete('/subcategories/:subId', async (req, res) => {
  try {
    await pool.query('DELETE FROM subcategories WHERE id = ?', [Number(req.params.subId)]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/categories/subcategories/:subId]', err);
    res.status(500).json({ error: 'Failed to delete subcategory.' });
  }
});

export default router;
