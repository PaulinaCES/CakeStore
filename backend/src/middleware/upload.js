import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { randomCode } from '../utils/helpers.js';

fs.mkdirSync(env.uploadDir, { recursive: true });

const TIPOS_PERMITIDOS = new Set(['image/webp', 'image/jpeg', 'image/png', 'image/avif']);
const EXTENSIONES = {
  'image/webp': '.webp',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/avif': '.avif',
};

const almacenamiento = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.uploadDir),
  filename: (_req, file, cb) => {
    const extension = EXTENSIONES[file.mimetype] || '.webp';
    const nombre = `${Date.now()}-${randomCode(8)}${extension}`;
    cb(null, nombre);
  },
});

const filtroArchivos = (_req, file, cb) => {
  if (!TIPOS_PERMITIDOS.has(file.mimetype)) {
    const error = new Error('Formato no permitido. Suba una imagen JPEG, PNG, AVIF o WebP.');
    error.status = 400;
    return cb(error);
  }
  return cb(null, true);
};

/**
 * Campo unico "imagen". El frontend convierte a WebP antes de subir para
 * que las fotografias viajen y se sirvan optimizadas.
 */
export const subirImagen = multer({
  storage: almacenamiento,
  limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: filtroArchivos,
}).single('imagen');

/** Ruta publica relativa del archivo subido. */
export function urlDeArchivo(archivo) {
  if (!archivo) return null;
  return `/uploads/${path.basename(archivo.filename)}`;
}
