import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

const NOTE_SELECT = `
  SELECT n.*, c.title AS category_title, sc.title AS subcategory_title
  FROM notes n
  LEFT JOIN categories c ON c.id = n.category_id
  LEFT JOIN subcategories sc ON sc.id = n.subcategory_id
`;

async function fetchNoteById(id) {
  const [rows] = await pool.query(`${NOTE_SELECT} WHERE n.id = ?`, [id]);
  return rows[0] || null;
}

// GET /api/notes
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`${NOTE_SELECT} ORDER BY n.updated_at DESC, n.id DESC`);
    res.json({ notes: rows });
  } catch (err) {
    console.error('[GET /api/notes]', err);
    res.status(500).json({ error: 'Failed to load notes.' });
  }
});

// POST /api/notes
router.post('/', async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Title is required.' });

    const content = typeof req.body.content === 'string' ? req.body.content : '';
    const categoryId = req.body.category_id ? Number(req.body.category_id) : null;
    const subcategoryId = categoryId && req.body.subcategory_id ? Number(req.body.subcategory_id) : null;

    const [result] = await pool.query(
      'INSERT INTO notes (category_id, subcategory_id, title, content) VALUES (?, ?, ?, ?)',
      [categoryId, subcategoryId, title, content]
    );
    const note = await fetchNoteById(result.insertId);
    res.status(201).json({ note });
  } catch (err) {
    console.error('[POST /api/notes]', err);
    res.status(500).json({ error: 'Failed to create note.' });
  }
});

// PATCH /api/notes/:id
router.patch('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT * FROM notes WHERE id = ?', [id]);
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

    const nextCategoryId =
      req.body.category_id !== undefined
        ? req.body.category_id
          ? Number(req.body.category_id)
          : null
        : existing[0].category_id;

    if (req.body.category_id !== undefined) {
      updates.push('category_id = ?');
      params.push(nextCategoryId);
      if (!nextCategoryId && req.body.subcategory_id === undefined) {
        updates.push('subcategory_id = ?');
        params.push(null);
      }
    }
    if (req.body.subcategory_id !== undefined) {
      updates.push('subcategory_id = ?');
      params.push(nextCategoryId && req.body.subcategory_id ? Number(req.body.subcategory_id) : null);
    }

    if (updates.length > 0) {
      params.push(id);
      await pool.query(`UPDATE notes SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    const note = await fetchNoteById(id);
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
    await pool.query('DELETE FROM notes WHERE id = ?', [id]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[DELETE /api/notes/:id]', err);
    res.status(500).json({ error: 'Failed to delete note.' });
  }
});

export default router;
