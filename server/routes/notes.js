import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

const NOTE_SELECT = `
  SELECT n.*, c.title AS category_title, sc.title AS subcategory_title
  FROM notes n
  LEFT JOIN categories c ON c.id = n.category_id
  LEFT JOIN subcategories sc ON sc.id = n.subcategory_id
`;

async function fetchNoteById(id, userId) {
  const [rows] = await pool.query(`${NOTE_SELECT} WHERE n.id = ? AND n.user_id = ?`, [id, userId]);
  return rows[0] || null;
}

async function resolveUserCategoryIds(userId, rawCatId, rawSubId) {
  let categoryId = rawCatId ? Number(rawCatId) : null;
  let subcategoryId = categoryId && rawSubId ? Number(rawSubId) : null;

  if (categoryId) {
    const [catRows] = await pool.query(
      'SELECT id FROM categories WHERE id = ? AND user_id = ?',
      [categoryId, userId]
    );
    if (catRows.length === 0) {
      categoryId = null;
      subcategoryId = null;
    }
  }

  if (categoryId && subcategoryId) {
    const [subRows] = await pool.query(
      'SELECT id FROM subcategories WHERE id = ? AND category_id = ?',
      [subcategoryId, categoryId]
    );
    if (subRows.length === 0) subcategoryId = null;
  }

  return { categoryId, subcategoryId };
}

// GET /api/notes
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `${NOTE_SELECT} WHERE n.user_id = ? ORDER BY n.updated_at DESC, n.id DESC`,
      [req.user.id]
    );
    res.json({ notes: rows });
  } catch (err) {
    console.error('[GET /api/notes]', err);
    res.status(500).json({ error: 'Failed to load notes.' });
  }
});

// POST /api/notes
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    const content = typeof req.body.content === 'string' ? req.body.content : '';
    const { categoryId, subcategoryId } = await resolveUserCategoryIds(
      userId,
      req.body.category_id,
      req.body.subcategory_id
    );

    const [result] = await pool.query(
      'INSERT INTO notes (user_id, category_id, subcategory_id, title, content) VALUES (?, ?, ?, ?, ?)',
      [userId, categoryId, subcategoryId, title, content]
    );
    const note = await fetchNoteById(result.insertId, userId);
    res.status(201).json({ note });
  } catch (err) {
    console.error('[POST /api/notes]', err);
    res.status(500).json({ error: 'Failed to create note.' });
  }
});

// PATCH /api/notes/:id
router.patch('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);
    const [existing] = await pool.query(
      'SELECT * FROM notes WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    if (existing.length === 0) return res.status(404).json({ error: 'Note not found.' });

    const updates = [];
    const params = [];

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return res.status(400).json({ error: 'Title cannot be empty.' });
      updates.push('title = ?');
      params.push(title);
    }
    if (req.body.content !== undefined) {
      updates.push('content = ?');
      params.push(typeof req.body.content === 'string' ? req.body.content : '');
    }

    if (req.body.category_id !== undefined || req.body.subcategory_id !== undefined) {
      const rawCat =
        req.body.category_id !== undefined ? req.body.category_id : existing[0].category_id;
      const rawSub =
        req.body.subcategory_id !== undefined
          ? req.body.subcategory_id
          : req.body.category_id !== undefined && !req.body.category_id
            ? null
            : existing[0].subcategory_id;
      const { categoryId, subcategoryId } = await resolveUserCategoryIds(userId, rawCat, rawSub);
      updates.push('category_id = ?', 'subcategory_id = ?');
      params.push(categoryId, subcategoryId);
    }

    if (updates.length > 0) {
      params.push(id, userId);
      await pool.query(
        `UPDATE notes SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
        params
      );
    }

    const note = await fetchNoteById(id, userId);
    res.json({ note });
  } catch (err) {
    console.error('[PATCH /api/notes/:id]', err);
    res.status(500).json({ error: 'Failed to update note.' });
  }
});

// DELETE /api/notes/:id
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/notes/:id]', err);
    res.status(500).json({ error: 'Failed to delete note.' });
  }
});

export default router;
