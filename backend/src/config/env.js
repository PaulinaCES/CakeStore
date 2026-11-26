import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..', '..');

function required(name) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(
      `Falta la variable de entorno "${name}". Revise el archivo backend/.env (puede copiar .env.example).`
    );
  }
  return value;
}

function optional(name, fallback) {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

const nodeEnv = optional('NODE_ENV', 'development');
const port = Number(optional('PORT', '4000'));
const dbPassword = process.env.DB_PASSWORD ?? '';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('La variable PORT debe ser un puerto válido entre 1 y 65535.');
}
if (nodeEnv === 'production' && !dbPassword) {
  throw new Error('Defina DB_PASSWORD para conectar MySQL en producción.');
}

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  port,

  db: {
    host: optional('DB_HOST', '127.0.0.1'),
    port: Number(optional('DB_PORT', '3306')),
    user: required('DB_USER'),
    password: dbPassword,
    database: required('DB_NAME'),
  },

  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: optional('JWT_EXPIRES_IN', '7d'),

  corsOrigins: optional('CORS_ORIGINS', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  mail: {
    provider: optional('MAIL_PROVIDER', 'resend'),
    resendApiKey: optional('RESEND_API_KEY', ''),
    from: optional('MAIL_FROM', 'CakeStore <no-reply@cakestore.local>'),
  },

  publicApiUrl: optional('PUBLIC_API_URL', 'http://localhost:4000'),
  uploadDir: path.resolve(backendRoot, optional('UPLOAD_DIR', 'uploads')),
  maxUploadBytes: Number(optional('MAX_UPLOAD_MB', '5')) * 1024 * 1024,

  reminderCron: optional('REMINDER_CRON', '*/10 * * * *'),

  nominatim: {
    url: optional('NOMINATIM_URL', 'https://nominatim.openstreetmap.org'),
    userAgent: optional('NOMINATIM_USER_AGENT', 'CakeStoreApp/1.0'),
  },
};
