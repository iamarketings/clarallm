import express from 'express';
import cors from 'cors';
import config from '../../config/config.js';
import userService from '../services/userService.js';
import messageService from '../services/messageService.js';
import mediaService from '../services/mediaService.js';
import todoService from '../services/todoService.js';
import fs from 'fs';

const app = express();

app.use(cors({ origin: config.api.corsOrigins }));
app.use(express.json());

// Routes utilisateurs
app.get('/api/users', (req, res) => {
  const users = userService.getAllActiveUsers();
  res.json({ success: true, data: users });
});

app.get('/api/users/:id', (req, res) => {
  const user = userService.getUserById(parseInt(req.params.id));
  if (!user) return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });
  res.json({ success: true, data: user });
});

app.get('/api/users/:id/stats', (req, res) => {
  const stats = userService.getUserStats(parseInt(req.params.id));
  if (!stats) return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });
  res.json({ success: true, data: stats });
});

// Routes messages
app.get('/api/messages', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const messages = messageService.getRecentMessages(limit);
  res.json({ success: true, data: messages });
});

app.get('/api/users/:id/messages', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  const messages = messageService.getMessagesByUserId(parseInt(req.params.id), limit);
  res.json({ success: true, data: messages });
});

// Routes médias
app.get('/api/media', (req, res) => {
  const type = req.query.type || null;
  const limit = parseInt(req.query.limit) || 50;
  const media = mediaService.getRecentMedia(type, limit);
  res.json({ success: true, data: media });
});

app.get('/api/users/:id/media', (req, res) => {
  const type = req.query.type || null;
  const limit = parseInt(req.query.limit) || 100;
  const media = mediaService.getMediaByUserId(parseInt(req.params.id), type, limit);
  res.json({ success: true, data: media });
});

app.get('/api/media/:id/download', (req, res) => {
  const media = mediaService.getMediaById(parseInt(req.params.id));
  if (!media) return res.status(404).json({ success: false, error: 'Média introuvable' });
  
  if (!fs.existsSync(media.filepath)) {
    return res.status(404).json({ success: false, error: 'Fichier introuvable' });
  }
  
  res.download(media.filepath, media.filename);
});

// Routes todos
app.get('/api/users/:id/todos', (req, res) => {
  const todos = todoService.getTodosByUserId(parseInt(req.params.id));
  res.json({ success: true, data: todos });
});

// Statistiques globales
app.get('/api/stats', (req, res) => {
  const users = userService.getAllUsers();
  const mediaStats = mediaService.countMediaByType();
  const mediaSize = mediaService.getTotalMediaSize();
  
  res.json({
    success: true,
    data: {
      total_users: users.length,
      active_users: users.filter(u => u.is_active).length,
      media_by_type: mediaStats,
      total_media_size: mediaSize.total_size || 0,
      total_media_count: mediaSize.count || 0
    }
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

export function startServer() {
  app.listen(config.api.port, config.api.host, () => {
    console.log(`\n🌐 API REST démarrée sur http://${config.api.host}:${config.api.port}`);
    console.log(`📊 Stats: http://${config.api.host}:${config.api.port}/api/stats\n`);
  });
}

export default app;
