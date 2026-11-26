import { env } from '../config/env.js';
import { ETIQUETAS_ESTADO } from '../utils/helpers.js';

/** 404 uniforme para rutas no encontradas. */
export function notFound(req, res) {
  res.status(404).json({
    error: 'Recurso no encontrado.',
    metodo: req.method,
    ruta: req.originalUrl,
  });
}

/** Manejador central de errores: nunca expone detalles internos en produccion. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, _next) {
  let status = error.status || 500;
  let mensaje = error.message || 'Error interno del servidor.';

  // Errores conocidos de MySQL / multer
  if (error.code === 'ER_DUP_ENTRY') {
    status = 409;
    mensaje = 'El registro ya existe (valor duplicado).';
  } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    status = 400;
    mensaje = 'La referencia indicada no existe.';
  } else if (error.code === 'ER_ROW_IS_REFERENCED_2') {
    status = 409;
    mensaje = 'No se puede eliminar: el registro tiene informacion relacionada.';
  } else if (error.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    mensaje = `La imagen supera el tamano maximo permitido (${env.maxUploadBytes / (1024 * 1024)} MB).`;
  } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    status = 400;
    mensaje = 'Campo de archivo no esperado. Use el campo "imagen".';
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    status = 401;
    mensaje = 'Sesion invalida o expirada.';
  } else if (error instanceof SyntaxError && 'body' in error) {
    status = 400;
    mensaje = 'El cuerpo de la solicitud no es un JSON valido.';
  }

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl} ->`, error);
    if (env.isProd) mensaje = 'Error interno del servidor.';
  }

  res.status(status).json({
    error: mensaje,
    ...(error.codigo ? { codigo: error.codigo } : {}),
  });
}

/** Crea un error con codigo HTTP y mensaje controlado. */
export function crearError(status, mensaje, codigo) {
  const error = new Error(mensaje);
  error.status = status;
  if (codigo) error.codigo = codigo;
  return error;
}

export function etiquetaEstado(estado) {
  return ETIQUETAS_ESTADO[estado] || estado;
}
