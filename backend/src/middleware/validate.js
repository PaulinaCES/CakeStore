import { validationResult } from 'express-validator';

/** Convierte los errores de express-validator en una respuesta 422 uniforme. */
export function validar(req, res, next) {
  const resultado = validationResult(req);
  if (!resultado.isEmpty()) {
    return res.status(422).json({
      error: 'Datos invalidos en la solicitud.',
      detalles: resultado.array().map((error) => ({
        campo: error.path,
        mensaje: error.msg,
      })),
    });
  }
  return next();
}

export default validar;
