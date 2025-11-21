import dotenv from 'dotenv';
dotenv.config();

const config = {
  // WhatsApp Configuration
  whatsapp: {
    sessionPath: process.env.WHATSAPP_SESSION_PATH || './.wwebjs_auth',
    puppeteerOptions: {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    }
  },

  // API Configuration
  api: {
    port: process.env.API_PORT || 3000,
    host: process.env.API_HOST || 'localhost',
    corsOrigins: '*'
  },

  // Database Configuration
  database: {
    path: process.env.DATABASE_PATH || './database/bot.db'
  },

  // LLM Configuration
  llm: {
    enabled: true, // Activé
    apiKey: process.env.OPENROUTER_API_KEY,
    model: process.env.GEMINI_MODEL || 'google/gemini-2.5-flash',
    transcriptionModel: 'openai/whisper',
    baseURL: 'https://openrouter.ai/api/v1'
  },

  // Environment
  environment: process.env.NODE_ENV || 'development',

  // Media Configuration
  media: {
    paths: {
      images: './media/images',
      videos: './media/videos',
      audios: './media/audios'
    },
    maxFileSize: 50 * 1024 * 1024 // 50MB
  }
};

export default config;
