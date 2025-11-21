import todoService from '../services/todoService.js';

class TodoHandler {
  /**
   * Traiter une commande todo
   */
  async handleCommand(message, user) {
    const text = message.body.trim();
    const parts = text.split(' ');
    const command = parts[0].toLowerCase();

    try {
      switch (command) {
        case '/add':
          return await this.handleAdd(message, user, parts.slice(1).join(' '));
        
        case '/list':
          return await this.handleList(message, user);
        
        case '/done':
          return await this.handleDone(message, user, parts[1]);
        
        case '/delete':
          return await this.handleDelete(message, user, parts[1]);
        
        case '/clear':
          return await this.handleClear(message, user);
        
        case '/help':
          return await this.handleHelp(message);
        
        default:
          return null;
      }
    } catch (error) {
      console.error('Erreur todoHandler:', error);
      await message.reply('❌ Erreur lors du traitement de la commande');
    }
  }

  /**
   * Ajouter une tâche
   */
  async handleAdd(message, user, task) {
    if (!task) {
      await message.reply('❌ Usage: /add <tâche>');
      return;
    }

    const todo = todoService.createTodo(user.id, task);
    await message.reply(`✅ Tâche ajoutée (#${todo.id}): ${task}`);
  }

  /**
   * Lister les tâches
   */
  async handleList(message, user) {
    const todos = todoService.getTodosByUserId(user.id);
    
    if (todos.length === 0) {
      await message.reply('📝 Aucune tâche');
      return;
    }

    const pending = todos.filter(t => !t.completed);
    const completed = todos.filter(t => t.completed);

    let response = '📋 *Vos tâches:*\n\n';
    
    if (pending.length > 0) {
      response += '⏳ *En cours:*\n';
      pending.forEach(todo => {
        response += `#${todo.id} - ${todo.task}\n`;
      });
    }

    if (completed.length > 0) {
      response += '\n✅ *Terminées:*\n';
      completed.forEach(todo => {
        response += `#${todo.id} - ~~${todo.task}~~\n`;
      });
    }

    await message.reply(response);
  }

  /**
   * Marquer une tâche comme terminée
   */
  async handleDone(message, user, todoId) {
    if (!todoId) {
      await message.reply('❌ Usage: /done <id>');
      return;
    }

    const todo = todoService.getTodoById(parseInt(todoId));
    
    if (!todo || todo.user_id !== user.id) {
      await message.reply('❌ Tâche introuvable');
      return;
    }

    todoService.completeTodo(parseInt(todoId));
    await message.reply(`✅ Tâche #${todoId} terminée!`);
  }

  /**
   * Supprimer une tâche
   */
  async handleDelete(message, user, todoId) {
    if (!todoId) {
      await message.reply('❌ Usage: /delete <id>');
      return;
    }

    const todo = todoService.getTodoById(parseInt(todoId));
    
    if (!todo || todo.user_id !== user.id) {
      await message.reply('❌ Tâche introuvable');
      return;
    }

    todoService.deleteTodo(parseInt(todoId));
    await message.reply(`🗑️ Tâche #${todoId} supprimée`);
  }

  /**
   * Supprimer toutes les tâches complétées
   */
  async handleClear(message, user) {
    const deleted = todoService.deleteCompletedTodos(user.id);
    await message.reply(`🗑️ ${deleted} tâche(s) terminée(s) supprimée(s)`);
  }

  /**
   * Afficher l'aide
   */
  async handleHelp(message) {
    const help = `📚 *Commandes Todo:*

/add <tâche> - Ajouter une tâche
/list - Voir toutes les tâches  
/done <id> - Marquer comme terminée
/delete <id> - Supprimer une tâche
/clear - Supprimer les tâches terminées
/help - Afficher cette aide`;

    await message.reply(help);
  }

  /**
   * Vérifier si le message est une commande
   */
  isCommand(message) {
    return message.body && message.body.startsWith('/');
  }
}

export default new TodoHandler();
