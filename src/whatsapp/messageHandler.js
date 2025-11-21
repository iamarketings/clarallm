import userService from '../services/userService.js';
import messageService from '../services/messageService.js';
import mediaService from '../services/mediaService.js';
import todoHandler from '../handlers/todoHandler.js';
import llmHandler from '../handlers/llmHandler.js';
import audioConverter from '../utils/audioConverter.js';
import factExtractor from '../utils/factExtractor.js';
import userFactsService from '../services/userFactsService.js';
import fs from 'fs';
import path from 'path';
import config from '../../config/config.js';

class MessageHandler {
  constructor() {
    this.client = null;
    // Track users awaiting creator verification
    this.awaitingCreatorVerification = new Map();
  }

  setClient(client) {
    this.client = client;
  }

  /**
   * Gérer un message entrant
   */
  async handleMessage(message) {
    try {
      const contact = await message.getContact();

      // Créer ou mettre à jour l'utilisateur
      const user = userService.createOrUpdateUser(message.from, {
        name: contact.name,
        pushname: contact.pushname,
        phoneNumber: contact.number
      });

      // Sauvegarder le message
      const savedMessage = messageService.saveMessage(user.id, {
        messageId: message.id._serialized,
        type: message.type,
        content: message.body,
        isFromMe: message.fromMe,
        hasMedia: message.hasMedia
      });

      // Gérer les médias si présents
      let mediaPath = null;
      if (message.hasMedia) {
        mediaPath = await this.handleMedia(message, user.id, savedMessage.id);
      }

      // Ne traiter que les messages reçus (pas ceux envoyés)
      if (!message.fromMe) {
        const hasText = message.body && message.body.trim().length > 0;

        // Logs
        if (hasText) console.log(`📨 Message de ${contact.pushname}: ${message.body}`);
        if (message.hasMedia) console.log(`📎 Média reçu de ${contact.pushname}`);

        // 1. Commandes TODO (Prioritaire)
        if (hasText && todoHandler.isCommand(message)) {
          console.log('🔧 Commande détectée');
          await todoHandler.handleCommand(message, user);
          return;
        }

        // 2. Vérification du créateur (avant LLM)
        if (hasText) {
          // Vérifier si l'utilisateur est déjà vérifié comme créateur
          const isAlreadyCreator = userFactsService.isCreator(user.id);

          // Si l'utilisateur attend la vérification et répond
          if (this.awaitingCreatorVerification.has(user.id)) {
            const isCorrect = factExtractor.verifyCreatorAnswer(message.body);
            this.awaitingCreatorVerification.delete(user.id);

            if (isCorrect) {
              userFactsService.markAsCreator(user.id);
              await message.reply('🎉 Aheshman ! C\'est toi ! Je suis tellement contente de te parler ! 💖');
              console.log(`👑 Créateur vérifié: user ${user.id}`);
              return;
            } else {
              await message.reply('Hmm... pas la bonne réponse 🤔 Tu n\'es pas mon créateur alors !');
              return;
            }
          }

          // Détecter une revendication de créateur
          if (!isAlreadyCreator && factExtractor.detectCreatorClaim(message.body)) {
            this.awaitingCreatorVerification.set(user.id, Date.now());
            await message.reply('Oh vraiment ? 🤔 Prouve-le ! Quelle est la réponse à la vie ?');
            console.log(`🔐 Demande de vérification créateur: user ${user.id}`);
            return;
          }
        }

        // 3. LLM / IA
        if (config.llm.enabled && llmHandler.client) {
          try {
            let userText = message.body;
            let imageToAnalyze = null;
            let audioToProcess = null;

            // CAS 1: AUDIO
            if (message.hasMedia && mediaPath && mediaPath.includes('audios')) {
              console.log('🎤 Audio reçu, conversion et envoi au LLM...');
              const wavPath = await audioConverter.convertToWav(mediaPath);
              audioToProcess = wavPath;
              // L'audio sera envoyé directement au LLM, pas de transcription
              if (!userText) userText = "Écoute cet audio";
            }

            // CAS 2: IMAGE
            else if (message.hasMedia && mediaPath && mediaPath.includes('images')) {
              console.log('🖼️ Image reçue');
              imageToAnalyze = mediaPath;
              if (!userText) userText = "Regarde cette image";
            }

            // CAS 3: TEXTE SEUL (Déjà géré par userText = message.body)

            // Envoi au LLM (Unifié)
            if (userText || imageToAnalyze || audioToProcess) {
              console.log('🤖 Envoi au LLM...');
              const response = await llmHandler.chat(user.id, userText, imageToAnalyze, audioToProcess);

              if (response) {
                await message.reply(response);
                console.log('📤 Réponse envoyée');
              }
            }

          } catch (error) {
            console.error('❌ Erreur traitement LLM:', error);
            await message.reply('❌ Oups, j\'ai eu un petit bug...');
          }
        }
      }

    } catch (error) {
      console.error('Erreur handleMessage:', error);
    }
  }

  /**
   * Télécharger et sauvegarder un média
   */
  async handleMedia(message, userId, messageId) {
    try {
      const media = await message.downloadMedia();

      if (!media) {
        console.log('⚠️  Impossible de télécharger le média');
        return;
      }

      // Déterminer le type et le dossier
      let mediaType = 'images';
      if (media.mimetype.startsWith('video/')) {
        mediaType = 'videos';
      } else if (media.mimetype.startsWith('audio/')) {
        mediaType = 'audios';
      }

      // Générer un nom de fichier unique
      const timestamp = Date.now();
      const extension = media.mimetype.split('/')[1].split(';')[0];
      const filename = `${userId}_${timestamp}.${extension}`;
      const filepath = path.join(config.media.paths[mediaType], filename);

      // Sauvegarder le fichier
      fs.writeFileSync(filepath, media.data, 'base64');

      // Sauvegarder les métadonnées dans la base de données
      mediaService.saveMedia(userId, {
        messageId: messageId,
        type: mediaType.slice(0, -1), // remove 's'
        filename: filename,
        filepath: filepath,
        mimetype: media.mimetype,
        size: Buffer.from(media.data, 'base64').length,
        caption: message.body || null
      });

      console.log(`💾 Média sauvegardé: ${filename}`);

      return filepath;

    } catch (error) {
      console.error('Erreur handleMedia:', error);
      return null;
    }
  }
}

export default new MessageHandler();
