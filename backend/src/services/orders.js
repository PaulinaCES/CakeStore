import { execute, query, queryOne, withTransaction } from '../config/db.js';
import { etiquetaEstado } from '../middleware/error.js';
import { devolverExistencias } from './inventory.js';
import { encolarCorreo, notificarEnApp } from './notifications.js';
import { plantillas } from './mailer.js';

/** Pedido completo (cabecera + detalle + datos de la contraparte). */
export async function obtenerPedidoCompleto(id) {
  const pedido = await queryOne(
    `SELECT p.*, pa.nombre AS pasteleria, pa.slug AS pasteleria_slug,
            pa.telefono AS pasteleria_telefono, pa.municipio AS pasteleria_municipio,
            u.nombre AS cliente, u.email AS cliente_email, u.telefono AS cliente_telefono
       FROM pedidos p
       JOIN pastelerias pa ON pa.id = p.pasteleria_id
       JOIN usuarios u ON u.id = p.cliente_id
      WHERE p.id = ? LIMIT 1`,
    [id]
  );
  if (!pedido) return null;

  const detalles = await query(
    `SELECT d.id, d.producto_id, d.nombre_producto, d.precio_unitario, d.cantidad, d.subtotal,
            pr.imagen_url, pr.slug AS producto_slug
       FROM pedido_detalles d
       LEFT JOIN productos pr ON pr.id = d.producto_id
      WHERE d.pedido_id = ?
      ORDER BY d.id`,
    [id]
  );

  const resenas = await query(
    `SELECT id, calificacion, comentario, tipo, estado, creado_en
       FROM resenas WHERE pedido_id = ?`,
    [id]
  );

  return {
    ...pedido,
    subtotal: Number(pedido.subtotal),
    costo_envio: Number(pedido.costo_envio),
    total: Number(pedido.total),
    etiqueta_estado: etiquetaEstado(pedido.estado),
    detalles: detalles.map((d) => ({
      ...d,
      precio_unitario: Number(d.precio_unitario),
      subtotal: Number(d.subtotal),
    })),
    resenas,
  };
}

const ESTADOS_PEDIDO = ['pendiente', 'confirmado', 'en_preparacion', 'listo', 'entregado', 'cancelado'];

/**
 * Cambia el estado de un pedido aplicando las reglas de negocio:
 * al cancelar se devuelven las existencias al inventario y se avisa al cliente.
 */
export async function cambiarEstadoPedido(pedido, nuevoEstado, notaVendedor = null) {
  if (!ESTADOS_PEDIDO.includes(nuevoEstado)) {
    const error = new Error('Estado de pedido no valido.');
    error.status = 400;
    throw error;
  }
  if (pedido.estado === nuevoEstado) return pedido;

  await withTransaction(async (connection) => {
    if (nuevoEstado === 'cancelado' && pedido.estado !== 'cancelado') {
      const [detalles] = await connection.execute(
        'SELECT producto_id, cantidad FROM pedido_detalles WHERE pedido_id = ?',
        [pedido.id]
      );
      for (const detalle of detalles) {
        await devolverExistencias(connection, detalle.producto_id, detalle.cantidad);
      }
    }
    await connection.execute(
      'UPDATE pedidos SET estado = ?, nota_vendedor = COALESCE(?, nota_vendedor) WHERE id = ?',
      [nuevoEstado, notaVendedor, pedido.id]
    );
  });

  const etiqueta = etiquetaEstado(nuevoEstado);
  const cliente = await queryOne('SELECT id, nombre, email FROM usuarios WHERE id = ?', [pedido.cliente_id]);

  await notificarEnApp({
    usuarioId: cliente.id,
    tipo: 'pedido_estado',
    titulo: `Pedido ${pedido.folio}: ${etiqueta}`,
    mensaje: `El estado de tu pedido cambio a ${etiqueta}.`,
    pedidoId: pedido.id,
  });

  await encolarCorreo({
    usuarioId: cliente.id,
    email: cliente.email,
    tipo: 'pedido_estado',
    plantilla: plantillas.cambioEstadoPedido({
      nombre: cliente.nombre,
      folio: pedido.folio,
      estado: etiqueta,
    }),
    pedidoId: pedido.id,
  });

  return { ...pedido, estado: nuevoEstado };
}

/** Elimina un pedido y devuelve existencias si no estaba cancelado. */
export async function eliminarPedidoConInventario(pedido) {
  await withTransaction(async (connection) => {
    if (pedido.estado !== 'cancelado' && pedido.estado !== 'entregado') {
      const [detalles] = await connection.execute(
        'SELECT producto_id, cantidad FROM pedido_detalles WHERE pedido_id = ?',
        [pedido.id]
      );
      for (const detalle of detalles) {
        await devolverExistencias(connection, detalle.producto_id, detalle.cantidad);
      }
    }
    await connection.execute('DELETE FROM pedidos WHERE id = ?', [pedido.id]);
  });
}

export { ESTADOS_PEDIDO };
export { execute };
