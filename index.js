import config from './config/config.js';
import dbManager from './config/database.js';
import whatsappClient from './src/whatsapp/client.js';
import messageHandler from './src/whatsapp/messageHandler.js';
import llmHandler from './src/handlers/llmHandler.js';
import { startServer } from './src/api/server.js';

console.log('🚀 Démarrage du Bot WhatsApp...\n');

// Initialiser la base de données
try {
  dbManager.initialize();
  console.log('✅ Base de données initialisée avec succès\n');
} catch (error) {
  console.error('❌ Erreur lors de l\'initialisation de la base de données:', error);
  process.exit(1);
}

// Initialiser le LLM si activé
if (config.llm.enabled) {
  try {
    llmHandler.initialize();
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation du LLM:', error);
  }
}

// Initialiser le client WhatsApp
try {
  console.log('📱 Initialisation du client WhatsApp...\n');
  whatsappClient.initialize();
  
  const client = whatsappClient.getClient();
  messageHandler.setClient(client);
  
  // Écouter les messages
  client.on('message', async (message) => {
    await messageHandler.handleMessage(message);
  });
  
} catch (error) {
  console.error('❌ Erreur lors de l\'initialisation du client WhatsApp:', error);
  process.exit(1);
}

// Démarrer l'API REST
try {
  startServer();
} catch (error) {
  console.error('❌ Erreur lors du démarrage de l\'API:', error);
}

// Gérer la fermeture propre
process.on('SIGINT', async () => {
  console.log('\n\n🛑 Arrêt du bot...');
  await whatsappClient.destroy();
  dbManager.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n\n🛑 Arrêt du bot...');
  await whatsappClient.destroy();
  dbManager.close();
  process.exit(0);
});
