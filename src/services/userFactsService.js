import dbManager from '../../config/database.js';

class UserFactsService {
    /**
     * Ajouter ou mettre à jour un fait utilisateur
     */
    setFact(userId, factType, factKey, factValue, confidence = 1.0) {
        const db = dbManager.getDatabase();

        try {
            // Vérifier si le fait existe déjà
            const existing = db.prepare(`
        SELECT id FROM user_facts 
        WHERE user_id = ? AND fact_type = ? AND fact_key = ?
      `).get(userId, factType, factKey);

            if (existing) {
                // Mettre à jour
                db.prepare(`
          UPDATE user_facts 
          SET fact_value = ?, confidence = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(factValue, confidence, existing.id);
                console.log(`📝 Fait mis à jour: ${factType}/${factKey} = ${factValue}`);
            } else {
                // Créer
                db.prepare(`
          INSERT INTO user_facts (user_id, fact_type, fact_key, fact_value, confidence)
          VALUES (?, ?, ?, ?, ?)
        `).run(userId, factType, factKey, factValue, confidence);
                console.log(`➕ Nouveau fait: ${factType}/${factKey} = ${factValue}`);
            }

            // Si c'est un nom, mettre à jour aussi dans users
            if (factType === 'personal' && factKey === 'preferred_name') {
                db.prepare('UPDATE users SET preferred_name = ? WHERE id = ?').run(factValue, userId);
            }

            return true;
        } catch (error) {
            console.error('Erreur setFact:', error);
            return false;
        }
    }

    /**
     * Récupérer tous les faits d'un utilisateur
     */
    getUserFacts(userId, factType = null) {
        const db = dbManager.getDatabase();

        let query = 'SELECT * FROM user_facts WHERE user_id = ?';
        const params = [userId];

        if (factType) {
            query += ' AND fact_type = ?';
            params.push(factType);
        }

        query += ' ORDER BY updated_at DESC';

        return db.prepare(query).all(...params);
    }

    /**
     * Récupérer un fait spécifique
     */
    getFact(userId, factType, factKey) {
        const db = dbManager.getDatabase();

        return db.prepare(`
      SELECT fact_value, confidence 
      FROM user_facts 
      WHERE user_id = ? AND fact_type = ? AND fact_key = ?
    `).get(userId, factType, factKey);
    }

    /**
     * Formater les faits pour inclusion dans le contexte
     */
    formatFactsForContext(userId) {
        const facts = this.getUserFacts(userId);

        if (facts.length === 0) return '';

        const grouped = {};
        facts.forEach(fact => {
            if (!grouped[fact.fact_type]) {
                grouped[fact.fact_type] = [];
            }
            grouped[fact.fact_type].push(`${fact.fact_key}: ${fact.fact_value}`);
        });

        let output = 'INFORMATIONS CONNUES SUR L\'UTILISATEUR:\n';

        if (grouped.personal) {
            output += '📋 Personnel: ' + grouped.personal.join(', ') + '\n';
        }
        if (grouped.preference) {
            output += '❤️ Préférences: ' + grouped.preference.join(', ') + '\n';
        }
        if (grouped.context) {
            output += '💭 Contexte: ' + grouped.context.join(', ') + '\n';
        }

        return output;
    }

    /**
     * Supprimer un fait
     */
    deleteFact(userId, factType, factKey) {
        const db = dbManager.getDatabase();

        db.prepare(`
      DELETE FROM user_facts 
      WHERE user_id = ? AND fact_type = ? AND fact_key = ?
    `).run(userId, factType, factKey);
    }

    /**
     * Marquer un utilisateur comme créateur
     */
    markAsCreator(userId) {
        const db = dbManager.getDatabase();

        db.prepare('UPDATE users SET is_creator = 1 WHERE id = ?').run(userId);
        this.setFact(userId, 'personal', 'role', 'creator', 1.0);
        console.log(`👑 Utilisateur ${userId} marqué comme créateur`);
    }

    /**
     * Vérifier si un utilisateur est le créateur
     */
    isCreator(userId) {
        const db = dbManager.getDatabase();

        const user = db.prepare('SELECT is_creator FROM users WHERE id = ?').get(userId);
        return user ? user.is_creator === 1 : false;
    }
}

export default new UserFactsService();
