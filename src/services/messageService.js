import dbManager from '../../config/database.js';

class MessageService {
  /**
   * Sauvegarder un message dans la base de données
   */
  saveMessage(userId, messageData) {
    const db = dbManager.getDatabase();
    
    try {
      const stmt = db.prepare(`
        INSERT INTO messages (user_id, message_id, type, content, is_from_me, has_media)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        userId,
        messageData.messageId,
        messageData.type,
        messageData.content,
        messageData.isFromMe ? 1 : 0,
        messageData.hasMedia ? 1 : 0
      );
      
      return this.getMessageById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erreur saveMessage:', error);
      throw error;
    }
  }

  /**
   * Récupérer un message par son ID
   */
  getMessageById(messageId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('SELECT * FROM messages WHERE id = ?');
    return stmt.get(messageId);
  }

  /**
   * Récupérer tous les messages d'un utilisateur
   */
  getMessagesByUserId(userId, limit = 100) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      SELECT * FROM messages 
      WHERE user_id = ? 
      ORDER BY timestamp DESC 
      LIMIT ?
    `);
    return stmt.all(userId, limit);
  }

  /**
   * Récupérer les messages récents (tous utilisateurs)
   */
  getRecentMessages(limit = 50) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      SELECT m.*, u.name, u.pushname, u.whatsapp_id
      FROM messages m
      JOIN users u ON m.user_id = u.id
      ORDER BY m.timestamp DESC
      LIMIT ?
    `);
    return stmt.all(limit);
  }

  /**
   * Rechercher des messages par contenu
   */
  searchMessages(searchTerm, userId = null) {
    const db = dbManager.getDatabase();
    
    if (userId) {
      const stmt = db.prepare(`
        SELECT * FROM messages 
        WHERE user_id = ? AND content LIKE ? 
        ORDER BY timestamp DESC
      `);
      return stmt.all(userId, `%${searchTerm}%`);
    } else {
      const stmt = db.prepare(`
        SELECT m.*, u.name, u.whatsapp_id
        FROM messages m
        JOIN users u ON m.user_id = u.id
        WHERE m.content LIKE ? 
        ORDER BY m.timestamp DESC
      `);
      return stmt.all(`%${searchTerm}%`);
    }
  }

  /**
   * Compter les messages d'un utilisateur
   */
  countMessagesByUserId(userId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('SELECT COUNT(*) as count FROM messages WHERE user_id = ?');
    const result = stmt.get(userId);
    return result.count;
  }

  /**
   * Compter les messages par type
   */
  countMessagesByType(userId = null) {
    const db = dbManager.getDatabase();
    
    if (userId) {
      const stmt = db.prepare(`
        SELECT type, COUNT(*) as count 
        FROM messages 
        WHERE user_id = ?
        GROUP BY type
      `);
      return stmt.all(userId);
    } else {
      const stmt = db.prepare(`
        SELECT type, COUNT(*) as count 
        FROM messages 
        GROUP BY type
      `);
      return stmt.all();
    }
  }

  /**
   * Supprimer les anciens messages (nettoyage)
   */
  deleteOldMessages(daysOld = 90) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      DELETE FROM messages 
      WHERE timestamp < datetime('now', '-' || ? || ' days')
    `);
    const result = stmt.run(daysOld);
    return result.changes;
  }
}

export default new MessageService();
