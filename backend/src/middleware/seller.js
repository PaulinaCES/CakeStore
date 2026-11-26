import { queryOne } from '../config/db.js';

/**
 * Carga en req.pasteleria la pasteleria del vendedor autenticado.
 * Politica clave: un vendedor solo puede operar sobre SU propia
 * pasteleria, nunca sobre la de otro.
 */
export async function cargarMiPasteleria(req, res, next) {
  const pasteleria = await queryOne('SELECT * FROM pastelerias WHERE usuario_id = ? LIMIT 1', [
    req.user.id,
  ]);
  if (!pasteleria) {
    return res.status(404).json({
      error: 'Todavia no ha registrado su pasteleria. Registrela para continuar.',
      codigo: 'SIN_PASTELERIA',
    });
  }
  req.pasteleria = pasteleria;
  return next();
}

/**
 * Verifica que un recurso (producto, pedido o encargo) pertenezca a la
 * pasteleria del vendedor autenticado.
 */
export async function exigirPropiedad(tabla, columnaId, req, res, next) {
  const id = req.params.id ?? req.params.productoId;
  const fila = await queryOne(
    `SELECT * FROM ${tabla} WHERE ${columnaId} = ? AND pasteleria_id = ? LIMIT 1`,
    [id, req.pasteleria.id]
  );
  if (!fila) {
    return res.status(404).json({
      error: 'El recurso no existe o no pertenece a su pasteleria.',
    });
  }
  req.recurso = fila;
  return next();
}
