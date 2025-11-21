import dbManager from '../../config/database.js';

class UserService {
  /**
   * Créer ou mettre à jour un utilisateur
   */
  createOrUpdateUser(whatsappId, data = {}) {
    const db = dbManager.getDatabase();
    
    try {
      // Vérifier si l'utilisateur existe
      const existing = this.getUserByWhatsappId(whatsappId);
      
      if (existing) {
        // Mettre à jour l'utilisateur existant
        const stmt = db.prepare(`
          UPDATE users 
          SET name = COALESCE(?, name),
              pushname = COALESCE(?, pushname),
              phone_number = COALESCE(?, phone_number),
              last_interaction = CURRENT_TIMESTAMP,
              message_count = message_count + 1
          WHERE whatsapp_id = ?
        `);
        
        stmt.run(data.name, data.pushname, data.phoneNumber, whatsappId);
        return this.getUserByWhatsappId(whatsappId);
      } else {
        // Créer un nouvel utilisateur
        const stmt = db.prepare(`
          INSERT INTO users (whatsapp_id, name, pushname, phone_number)
          VALUES (?, ?, ?, ?)
        `);
        
        const result = stmt.run(whatsappId, data.name, data.pushname, data.phoneNumber);
        return this.getUserById(result.lastInsertRowid);
      }
    } catch (error) {
      console.error('Erreur createOrUpdateUser:', error);
      throw error;
    }
  }

  /**
   * Récupérer un utilisateur par son ID WhatsApp
   */
  getUserByWhatsappId(whatsappId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('SELECT * FROM users WHERE whatsapp_id = ?');
    return stmt.get(whatsappId);
  }

  /**
   * Récupérer un utilisateur par son ID
   */
  getUserById(userId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(userId);
  }

  /**
   * Récupérer tous les utilisateurs actifs
   */
  getAllActiveUsers() {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      SELECT * FROM users 
      WHERE is_active = 1 
      ORDER BY last_interaction DESC
    `);
    return stmt.all();
  }

  /**
   * Récupérer tous les utilisateurs
   */
  getAllUsers() {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('SELECT * FROM users ORDER BY last_interaction DESC');
    return stmt.all();
  }

  /**
   * Marquer un utilisateur comme actif/inactif
   */
  setUserActive(whatsappId, isActive) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('UPDATE users SET is_active = ? WHERE whatsapp_id = ?');
    stmt.run(isActive ? 1 : 0, whatsappId);
  }

  /**
   * Obtenir les statistiques d'un utilisateur
   */
  getUserStats(userId) {
    const db = dbManager.getDatabase();
    
    const stmt = db.prepare(`
      SELECT 
        u.*,
        (SELECT COUNT(*) FROM messages WHERE user_id = u.id) as total_messages,
        (SELECT COUNT(*) FROM media WHERE user_id = u.id) as total_media,
        (SELECT COUNT(*) FROM todos WHERE user_id = u.id) as total_todos,
        (SELECT COUNT(*) FROM todos WHERE user_id = u.id AND completed = 0) as pending_todos
      FROM users u
      WHERE u.id = ?
    `);
    
    return stmt.get(userId);
  }

  /**
   * Incrémenter le compteur de messages
   */
  incrementMessageCount(userId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      UPDATE users 
      SET message_count = message_count + 1,
          last_interaction = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(userId);
  }
}

export default new UserService();
