import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { queryOne } from '../config/db.js';

function extraerToken(req) {
  const cabecera = req.headers.authorization || '';
  if (cabecera.startsWith('Bearer ')) return cabecera.slice(7).trim();
  return null;
}

async function usuarioDesdeToken(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  const usuario = await queryOne(
    'SELECT id, nombre, email, rol, estado FROM usuarios WHERE id = ? LIMIT 1',
    [payload.sub]
  );
  return usuario;
}

/** Adjunta req.user si el token es valido; continua siempre. */
export async function optionalAuth(req, _res, next) {
  const token = extraerToken(req);
  if (!token) return next();
  try {
    const usuario = await usuarioDesdeToken(token);
    if (usuario && usuario.estado === 'activo') req.user = usuario;
  } catch {
    // token invalido: se ignora silenciosamente en rutas publicas
  }
  return next();
}

/** Exige sesion activa. */
export async function requireAuth(req, res, next) {
  const token = extraerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'No autenticado. Inicie sesion para continuar.' });
  }
  try {
    const usuario = await usuarioDesdeToken(token);
    if (!usuario) return res.status(401).json({ error: 'Sesion invalida.' });
    if (usuario.estado !== 'activo') {
      return res.status(403).json({ error: 'Su cuenta esta suspendida. Contacte al administrador.' });
    }
    req.user = usuario;
    return next();
  } catch {
    return res.status(401).json({ error: 'Sesion expirada o invalida. Inicie sesion de nuevo.' });
  }
}

/** Restringe el acceso por rol. */
export function requireRole(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'No autenticado.' });
    if (!rolesPermitidos.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tiene permisos para realizar esta accion.' });
    }
    return next();
  };
}

/** Firma un JWT para el usuario indicado. */
export function firmarToken(usuario) {
  return jwt.sign({ sub: usuario.id, rol: usuario.rol }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}
