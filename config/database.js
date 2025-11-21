import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import config from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class DatabaseManager {
  constructor() {
    this.db = null;
  }

  /**
   * Initialiser la connexion à la base de données
   */
  initialize() {
    try {
      // Créer le dossier database s'il n'existe pas
      const dbDir = path.dirname(config.database.path);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      // Ouvrir la connexion SQLite
      this.db = new Database(config.database.path);
      this.db.pragma('journal_mode = WAL'); // Write-Ahead Logging pour meilleures performances
      this.db.pragma('foreign_keys = ON'); // Activer les clés étrangères

      console.log('✅ Base de données SQLite connectée:', config.database.path);

      // Exécuter le schéma si nécessaire
      this.initializeSchema();

      // Migration: Ajouter la colonne conversation_summary si elle n'existe pas
      try {
        this.db.prepare('SELECT conversation_summary FROM users LIMIT 1').get();
      } catch (err) {
        if (err.message.includes('no such column')) {
          console.log('🔧 Migration: Ajout de la colonne conversation_summary à la table users...');
          this.db.prepare('ALTER TABLE users ADD COLUMN conversation_summary TEXT').run();
        }
      }

      // Migration: Ajouter la colonne preferred_name si elle n'existe pas
      try {
        this.db.prepare('SELECT preferred_name FROM users LIMIT 1').get();
      } catch (err) {
        if (err.message.includes('no such column')) {
          console.log('🔧 Migration: Ajout de la colonne preferred_name à la table users...');
          this.db.prepare('ALTER TABLE users ADD COLUMN preferred_name TEXT').run();
        }
      }

      // Migration: Ajouter la colonne is_creator si elle n'existe pas
      try {
        this.db.prepare('SELECT is_creator FROM users LIMIT 1').get();
      } catch (err) {
        if (err.message.includes('no such column')) {
          console.log('🔧 Migration: Ajout de la colonne is_creator à la table users...');
          this.db.prepare('ALTER TABLE users ADD COLUMN is_creator INTEGER DEFAULT 0').run();
        }
      }

      // Migration: Créer la table user_facts si elle n'existe pas
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS user_facts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          fact_type TEXT NOT NULL,
          fact_key TEXT NOT NULL,
          fact_value TEXT NOT NULL,
          confidence REAL DEFAULT 1.0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        
        CREATE INDEX IF NOT EXISTS idx_user_facts_user_id ON user_facts(user_id);
        CREATE INDEX IF NOT EXISTS idx_user_facts_type ON user_facts(fact_type);
      `);
      console.log('✅ Table user_facts vérifiée/créée');

      return this.db;
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation de la base de données:', error);
      throw error;
    }
  }

  /**
   * Exécuter le schéma SQL
   */
  initializeSchema() {
    try {
      const schemaPath = path.join(__dirname, '../database/schema.sql');
      const schema = fs.readFileSync(schemaPath, 'utf-8');

      // Exécuter toutes les commandes SQL
      this.db.exec(schema);

      console.log('✅ Schéma de base de données initialisé');
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation du schéma:', error);
      throw error;
    }
  }

  /**
   * Obtenir l'instance de la base de données
   */
  getDatabase() {
    if (!this.db) {
      throw new Error('Base de données non initialisée. Appelez initialize() d\'abord.');
    }
    return this.db;
  }

  /**
   * Fermer la connexion à la base de données
   */
  close() {
    if (this.db) {
      this.db.close();
      console.log('✅ Connexion à la base de données fermée');
    }
  }

  /**
   * Exécuter une requête préparée
   */
  prepare(sql) {
    return this.db.prepare(sql);
  }

  /**
   * Exécuter une transaction
   */
  transaction(fn) {
    return this.db.transaction(fn);
  }
}

// Export singleton
const dbManager = new DatabaseManager();
export default dbManager;
