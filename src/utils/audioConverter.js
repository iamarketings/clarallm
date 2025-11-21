import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs';

class AudioConverter {
  /**
   * Convertir OPUS/OGG WhatsApp en WAV pour Gemini
   */
  async convertToWav(inputPath) {
    const outputPath = inputPath.replace(/\.ogg$/, '.wav');
    
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .toFormat('wav')
        .audioFrequency(16000)  // 16kHz optimal pour transcription
        .audioChannels(1)       // Mono
        .audioBitrate('128k')
        .on('end', () => {
          console.log('🔊 Conversion audio terminée:', outputPath);
          resolve(outputPath);
        })
        .on('error', (err) => {
          console.error('❌ Erreur conversion audio:', err);
          reject(err);
        })
        .save(outputPath);
    });
  }

  /**
   * Nettoyer les fichiers temporaires
   */
  async cleanup(filePath) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

export default new AudioConverter();
