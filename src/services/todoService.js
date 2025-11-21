import dbManager from '../../config/database.js';

class TodoService {
  /**
   * Créer une nouvelle tâche
   */
  createTodo(userId, task, priority = 'normal') {
    const db = dbManager.getDatabase();
    
    try {
      const stmt = db.prepare(`
        INSERT INTO todos (user_id, task, priority)
        VALUES (?, ?, ?)
      `);
      
      const result = stmt.run(userId, task, priority);
      return this.getTodoById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erreur createTodo:', error);
      throw error;
    }
  }

  /**
   * Récupérer une tâche par son ID
   */
  getTodoById(todoId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('SELECT * FROM todos WHERE id = ?');
    return stmt.get(todoId);
  }

  /**
   * Récupérer toutes les tâches d'un utilisateur
   */
  getTodosByUserId(userId, includeCompleted = true) {
    const db = dbManager.getDatabase();
    
    if (includeCompleted) {
      const stmt = db.prepare(`
        SELECT * FROM todos 
        WHERE user_id = ? 
        ORDER BY completed ASC, created_at DESC
      `);
      return stmt.all(userId);
    } else {
      const stmt = db.prepare(`
        SELECT * FROM todos 
        WHERE user_id = ? AND completed = 0 
        ORDER BY created_at DESC
      `);
      return stmt.all(userId);
    }
  }

  /**
   * Récupérer les tâches en cours (non complétées)
   */
  getPendingTodos(userId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      SELECT * FROM todos 
      WHERE user_id = ? AND completed = 0 
      ORDER BY 
        CASE priority 
          WHEN 'high' THEN 1 
          WHEN 'normal' THEN 2 
          WHEN 'low' THEN 3 
        END,
        created_at DESC
    `);
    return stmt.all(userId);
  }

  /**
   * Récupérer les tâches complétées
   */
  getCompletedTodos(userId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      SELECT * FROM todos 
      WHERE user_id = ? AND completed = 1 
      ORDER BY completed_at DESC
    `);
    return stmt.all(userId);
  }

  /**
   * Marquer une tâche comme complétée
   */
  completeTodo(todoId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      UPDATE todos 
      SET completed = 1, completed_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    const result = stmt.run(todoId);
    return result.changes > 0;
  }

  /**
   * Marquer une tâche comme non complétée
   */
  uncompleteTodo(todoId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      UPDATE todos 
      SET completed = 0, completed_at = NULL 
      WHERE id = ?
    `);
    const result = stmt.run(todoId);
    return result.changes > 0;
  }

  /**
   * Supprimer une tâche
   */
  deleteTodo(todoId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare('DELETE FROM todos WHERE id = ?');
    const result = stmt.run(todoId);
    return result.changes > 0;
  }

  /**
   * Mettre à jour une tâche
   */
  updateTodo(todoId, updates) {
    const db = dbManager.getDatabase();
    
    const fields = [];
    const values = [];
    
    if (updates.task !== undefined) {
      fields.push('task = ?');
      values.push(updates.task);
    }
    
    if (updates.priority !== undefined) {
      fields.push('priority = ?');
      values.push(updates.priority);
    }
    
    if (fields.length === 0) return false;
    
    values.push(todoId);
    
    const stmt = db.prepare(`
      UPDATE todos 
      SET ${fields.join(', ')} 
      WHERE id = ?
    `);
    
    const result = stmt.run(...values);
    return result.changes > 0;
  }

  /**
   * Compter les tâches d'un utilisateur
   */
  countTodos(userId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN completed = 0 THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
      FROM todos 
      WHERE user_id = ?
    `);
    return stmt.get(userId);
  }

  /**
   * Supprimer toutes les tâches complétées d'un utilisateur
   */
  deleteCompletedTodos(userId) {
    const db = dbManager.getDatabase();
    const stmt = db.prepare(`
      DELETE FROM todos 
      WHERE user_id = ? AND completed = 1
    `);
    const result = stmt.run(userId);
    return result.changes;
  }
}

export default new TodoService();
