import { crearError } from '../middleware/error.js';

/**
 * Reserva existencias dentro de una transaccion usando SELECT ... FOR UPDATE.
 * Esto bloquea la fila de inventario y evita que dos compras simultaneas
 * vendan la misma ultima pieza.
 */
export async function reservarExistencias(connection, productoId, cantidad) {
  const [filas] = await connection.execute(
    `SELECT i.existencias, i.minimo_alerta, p.estado, p.nombre, p.precio, p.precio_oferta, p.pasteleria_id
       FROM inventario i
       JOIN productos p ON p.id = i.producto_id
      WHERE i.producto_id = ?
      FOR UPDATE`,
    [productoId]
  );

  if (!filas.length) {
    throw crearError(400, 'Uno de los productos de la lista ya no existe.', 'PRODUCTO_INEXISTENTE');
  }

  const fila = filas[0];
  if (fila.estado !== 'publicado') {
    throw crearError(409, `El producto "${fila.nombre}" no esta disponible.`, 'PRODUCTO_NO_DISPONIBLE');
  }
  if (Number(fila.existencias) < Number(cantidad)) {
    throw crearError(
      409,
      `Solo quedan ${fila.existencias} piezas de "${fila.nombre}". Ajusta tu carrito.`,
      'EXISTENCIAS_INSUFICIENTES'
    );
  }

  await connection.execute(
    'UPDATE inventario SET existencias = existencias - ? WHERE producto_id = ?',
    [cantidad, productoId]
  );

  return {
    productoId,
    nombre: fila.nombre,
    precio: Number(fila.precio_oferta ?? fila.precio),
    pasteleriaId: fila.pasteleria_id,
    existenciasRestantes: Number(fila.existencias) - Number(cantidad),
  };
}

/** Devuelve existencias al inventario (por ejemplo al cancelar un pedido). */
export async function devolverExistencias(connection, productoId, cantidad) {
  if (!productoId) return;
  await connection.execute(
    'UPDATE inventario SET existencias = existencias + ? WHERE producto_id = ?',
    [cantidad, productoId]
  );
}
