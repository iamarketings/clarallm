/**
 * Système de cache utilisateur pour optimiser les performances
 * et réduire les appels à la base de données
 */

class UserCache {
  constructor() {
    this.cache = new Map();
    this.conversationCache = new Map();
    this.ttl = 30 * 60 * 1000; // 30 minutes
  }

  /**
   * Créer une clé de cache
   */
  _getCacheKey(userId, type = 'user') {
    return `${type}_${userId}`;
  }

  /**
   * Mettre en cache les données utilisateur
   */
  setUser(userId, userData) {
    const key = this._getCacheKey(userId, 'user');
    this.cache.set(key, {
      data: userData,
      timestamp: Date.now()
    });
  }

  /**
   * Récupérer l'utilisateur du cache
   */
  getUser(userId) {
    const key = this._getCacheKey(userId, 'user');
    const cached = this.cache.get(key);

    if (!cached) return null;

    // Vérifier l'expiration
    if (Date.now() - cached.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Mettre en cache l'historique de conversation
   */
  setConversationHistory(userId, history) {
    const key = this._getCacheKey(userId, 'conversation');
    this.conversationCache.set(key, {
      data: history,
      timestamp: Date.now()
    });
  }

  /**
   * Récupérer l'historique du cache
   */
  getConversationHistory(userId) {
    const key = this._getCacheKey(userId, 'conversation');
    const cached = this.conversationCache.get(key);

    if (!cached) return null;

    // Historique valide pendant 10 minutes
    if (Date.now() - cached.timestamp > 10 * 60 * 1000) {
      this.conversationCache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Ajouter un message à l'historique en cache
   */
  appendToConversation(userId, message) {
    const key = this._getCacheKey(userId, 'conversation');
    const cached = this.conversationCache.get(key);

    if (cached) {
      cached.data.push(message);
      cached.timestamp = Date.now();
    } else {
      this.conversationCache.set(key, {
        data: [message],
        timestamp: Date.now()
      });
    }
  }

  /**
   * Mettre en cache les statistiques utilisateur
   */
  setUserStats(userId, stats) {
    const key = this._getCacheKey(userId, 'stats');
    this.cache.set(key, {
      data: stats,
      timestamp: Date.now()
    });
  }

  /**
   * Récupérer les stats du cache
   */
  getUserStats(userId) {
    const key = this._getCacheKey(userId, 'stats');
    const cached = this.cache.get(key);

    if (!cached) return null;

    // Stats valides pendant 5 minutes
    if (Date.now() - cached.timestamp > 5 * 60 * 1000) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Invalider le cache d'un utilisateur
   */
  invalidateUser(userId) {
    const userKey = this._getCacheKey(userId, 'user');
    const statsKey = this._getCacheKey(userId, 'stats');
    
    this.cache.delete(userKey);
    this.cache.delete(statsKey);
  }

  /**
   * Invalider l'historique de conversation
   */
  invalidateConversation(userId) {
    const key = this._getCacheKey(userId, 'conversation');
    this.conversationCache.delete(key);
  }

  /**
   * Nettoyer le cache expiré
   */
  cleanup() {
    const now = Date.now();

    // Nettoyer le cache principal
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > this.ttl) {
        this.cache.delete(key);
      }
    }

    // Nettoyer le cache de conversations
    for (const [key, value] of this.conversationCache.entries()) {
      if (now - value.timestamp > 10 * 60 * 1000) {
        this.conversationCache.delete(key);
      }
    }
  }

  /**
   * Vider tout le cache
   */
  clear() {
    this.cache.clear();
    this.conversationCache.clear();
  }

  /**
   * Obtenir les statistiques du cache
   */
  getStats() {
    return {
      totalEntries: this.cache.size,
      conversationEntries: this.conversationCache.size,
      memoryUsage: process.memoryUsage().heapUsed
    };
  }
}

// Singleton
const userCache = new UserCache();

// Nettoyer le cache toutes les 10 minutes
setInterval(() => {
  userCache.cleanup();
  console.log('🧹 Cache nettoyé');
}, 10 * 60 * 1000);

export default userCache;
