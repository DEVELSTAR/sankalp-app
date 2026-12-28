import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { testConnection } from './config/db.js';
import { ensureSchema } from './config/migrations.js';
import { requireAuth } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import homeRoutes from './routes/home.js';
import completionsRoutes from './routes/completions.js';
import trackRoutes from './routes/track.js';
import categoriesRoutes from './routes/categories.js';
import sankalpsRoutes from './routes/sankalps.js';
import tasksRoutes from './routes/tasks.js';
import subtasksRoutes from './routes/subtasks.js';
import notesRoutes from './routes/notes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load .env from project root regardless of Passenger working directory
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Sankalp API',
    uptime: process.uptime(),
  });
});

app.get('/api/db-status', async (req, res) => {
  const ok = await testConnection();
  res.json({
    connected: ok,
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER ? `${process.env.DB_USER.slice(0, 3)}***` : 'missing (defaults to root)',
    database: process.env.DB_NAME || 'sankalp_discipline_db',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/home', requireAuth, homeRoutes);
app.use('/api/completions', requireAuth, completionsRoutes);
app.use('/api/track', requireAuth, trackRoutes);
app.use('/api/categories', requireAuth, categoriesRoutes);
app.use('/api/sankalps', requireAuth, sankalpsRoutes);
app.use('/api/tasks', requireAuth, tasksRoutes);
app.use('/api/subtasks', requireAuth, subtasksRoutes);
app.use('/api/notes', requireAuth, notesRoutes);

const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) {
      res.status(200).send(`
        <!DOCTYPE html>
        <html>
          <head><title>Sankalp API</title></head>
          <body style="font-family:sans-serif;text-align:center;padding:50px;">
            <h2>Sankalp API Server Running</h2>
            <p>Run <code>npm run build</code> or start Vite dev server.</p>
          </body>
        </html>
      `);
    }
  });
});

app.listen(PORT, async () => {
  console.log(`[Sankalp Server] Listening on port ${PORT}`);
  console.log(`[Sankalp Server] Environment: ${process.env.NODE_ENV || 'development'}`);
  const connected = await testConnection();
  if (connected) {
    await ensureSchema();
  }
});
