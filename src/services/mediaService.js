import dbManager from '../../config/database.js';

class MediaService {
  /**
   * Sauvegarder un média dans la base de données
   */
  saveMedia(userId, mediaData) {
    const db = dbManager.getDatabase();
    
    try {
      const stmt = db.prepare(`
        INSERT INTO media (
          user_id, message_id, type, filename, filepath, 
          mimetype, size, caption, width, height, duration
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        userId,
        mediaData.messageId || null,
        mediaData.type,
        mediaData.filename,
        mediaData.filepath,
        mediaData.mimetype || null,
        mediaData.size || null,
        mediaData.caption || null,
        mediaData.width || null,
        mediaData.height || null,
        mediaData.duration || null
      );
      
      return this.getMediaById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erreur saveMedia:', error);
      throw error;
    }
  }

  /**
   * Récupérer un média par son ID
   */
  getMediaById(mediaId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('SELECT * FROM media WHERE id = ?');
    return stmt.get(mediaId);
  }

  /**
   * Récupérer tous les médias d'un utilisateur
   */
  getMediaByUserId(userId, type = null, limit = 100) {
    const db = dbManager.getDatabase();
    
    if (type) {
      const stmt = db.prepare(`
        SELECT * FROM media 
        WHERE user_id = ? AND type = ?
        ORDER BY timestamp DESC 
        LIMIT ?
      `);
      return stmt.all(userId, type, limit);
    } else {
      const stmt = db.prepare(`
        SELECT * FROM media 
        WHERE user_id = ? 
        ORDER BY timestamp DESC 
        LIMIT ?
      `);
      return stmt.all(userId, limit);
    }
  }

  /**
   * Récupérer les médias récents
   */
  getRecentMedia(type = null, limit = 50) {
    const db = dbManager.getDatabase();
    
    if (type) {
      const stmt = db.prepare(`
        SELECT m.*, u.name, u.whatsapp_id
        FROM media m
        JOIN users u ON m.user_id = u.id
        WHERE m.type = ?
        ORDER BY m.timestamp DESC
        LIMIT ?
      `);
      return stmt.all(type, limit);
    } else {
      const stmt = db.prepare(`
        SELECT m.*, u.name, u.whatsapp_id
        FROM media m
        JOIN users u ON m.user_id = u.id
        ORDER BY m.timestamp DESC
        LIMIT ?
      `);
      return stmt.all(limit);
    }
  }

  /**
   * Compter les médias par type
   */
  countMediaByType(userId = null) {
    const db = dbManager.getDatabase();
    
    if (userId) {
      const stmt = db.prepare(`
        SELECT type, COUNT(*) as count 
        FROM media 
        WHERE user_id = ?
        GROUP BY type
      `);
      return stmt.all(userId);
    } else {
      const stmt = db.prepare(`
        SELECT type, COUNT(*) as count 
        FROM media 
        GROUP BY type
      `);
      return stmt.all();
    }
  }

  /**
   * Obtenir la taille totale des médias
   */
  getTotalMediaSize(userId = null) {
    const db = dbManager.getDatabase();
    
    if (userId) {
      const stmt = db.prepare(`
        SELECT SUM(size) as total_size, COUNT(*) as count
        FROM media 
        WHERE user_id = ?
      `);
      return stmt.get(userId);
    } else {
      const stmt = db.prepare(`
        SELECT SUM(size) as total_size, COUNT(*) as count
        FROM media
      `);
      return stmt.get();
    }
  }

  /**
   * Supprimer un média
   */
  deleteMedia(mediaId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('DELETE FROM media WHERE id = ?');
    const result = stmt.run(mediaId);
    return result.changes > 0;
  }

  /**
   * Supprimer les anciens médias
   */
  deleteOldMedia(daysOld = 90) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      DELETE FROM media 
      WHERE timestamp < datetime('now', '-' || ? || ' days')
    `);
    const result = stmt.run(daysOld);
    return result.changes;
  }
}

export default new MediaService();
