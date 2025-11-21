import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';
import config from '../../config/config.js';

class WhatsAppClient {
  constructor() {
    this.client = null;
    this.isReady = false;
  }

  /**
   * Initialiser le client WhatsApp
   */
  initialize() {
    this.client = new Client({
      authStrategy: new LocalAuth({
        dataPath: config.whatsapp.sessionPath
      }),
      puppeteer: config.whatsapp.puppeteerOptions
    });

    this.setupEventHandlers();
    this.client.initialize();
  }

  /**
   * Configurer les gestionnaires d'événements
   */
  setupEventHandlers() {
    // QR Code pour authentification
    this.client.on('qr', (qr) => {
      console.log('\n📱 Scannez ce QR code avec WhatsApp:\n');
      qrcode.generate(qr, { small: true });
      console.log('\n');
    });

    // Authentification réussie
    this.client.on('authenticated', () => {
      console.log('✅ Authentification réussie');
    });

    // Échec d'authentification
    this.client.on('auth_failure', (msg) => {
      console.error('❌ Échec d\'authentification:', msg);
    });

    // Client prêt
    this.client.on('ready', () => {
      console.log('✅ Client WhatsApp prêt et connecté!');
      this.isReady = true;
    });

    // Déconnexion
    this.client.on('disconnected', (reason) => {
      console.log('⚠️  Client déconnecté:', reason);
      this.isReady = false;
    });

    // Chargement de la session
    this.client.on('loading_screen', (percent, message) => {
      console.log(`⏳ Chargement: ${percent}% - ${message}`);
    });
  }

  /**
   * Obtenir l'instance du client
   */
  getClient() {
    return this.client;
  }

  /**
   * Vérifier si le client est prêt
   */
  isClientReady() {
    return this.isReady;
  }

  /**
   * Envoyer un message
   */
  async sendMessage(chatId, message) {
    if (!this.isReady) {
      throw new Error('Client WhatsApp non prêt');
    }
    return await this.client.sendMessage(chatId, message);
  }

  /**
   * Fermer le client
   */
  async destroy() {
    if (this.client) {
      await this.client.destroy();
      console.log('✅ Client WhatsApp fermé');
    }
  }
}

export default new WhatsAppClient();
