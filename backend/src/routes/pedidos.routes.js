import { Router } from 'express';
import { body, param } from 'express-validator';
import { query, queryOne, withTransaction } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validar } from '../middleware/validate.js';
import { crearError } from '../middleware/error.js';
import { reservarExistencias } from '../services/inventory.js';
import { encolarCorreo, notificarEnApp } from '../services/notifications.js';
import { plantillas } from '../services/mailer.js';
import { cambiarEstadoPedido, ESTADOS_PEDIDO, obtenerPedidoCompleto } from '../services/orders.js';
import { generateFolio, toFloat, toInt, textoONull } from '../utils/helpers.js';

const router = Router();

router.use(requireAuth);

/**
 * POST /api/pedidos
 * Crea un pedido. Las existencias se descuentan dentro de una transaccion
 * con bloqueo de fila, de modo que las ultimas piezas no se venden dos veces.
 */
router.post(
  '/',
  requireRole('cliente'),
  [
    body('pasteleria_id').isInt({ min: 1 }).withMessage('Seleccione una pasteleria valida.'),
    body('items').isArray({ min: 1 }).withMessage('El pedido debe incluir al menos un producto.'),
    body('tipo_entrega').optional().isIn(['recoger', 'domicilio']),
    body('metodo_pago').optional().isIn(['efectivo', 'transferencia', 'tarjeta']),
    body('fecha_entrega').optional({ checkFalsy: true }).isISO8601().withMessage('Indique una fecha y hora de entrega válidas.'),
    body('contacto_nombre').optional({ checkFalsy: true }).trim().isLength({ min: 3, max: 120 }),
    body('contacto_telefono').optional({ checkFalsy: true }).trim().matches(/^[0-9+()\s-]{7,30}$/),
    body('nota_cliente').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const {
      pasteleria_id,
      items,
      tipo_entrega = 'recoger',
      direccion_entrega,
      lat_entrega,
      lng_entrega,
      fecha_entrega,
      metodo_pago = 'efectivo',
      nota_cliente,
      contacto_nombre,
      contacto_telefono,
    } = req.body;

    for (const item of items) {
      if (!Number.isInteger(Number(item.producto_id)) || Number(item.producto_id) <= 0) {
        throw crearError(400, 'Cada producto debe tener un identificador valido.', 'ITEM_INVALIDO');
      }
      if (!Number.isInteger(Number(item.cantidad)) || Number(item.cantidad) <= 0) {
        throw crearError(400, 'La cantidad debe ser un numero entero mayor a cero.', 'ITEM_INVALIDO');
      }
    }

    if (tipo_entrega === 'domicilio' && !textoONull(direccion_entrega)) {
      throw crearError(400, 'Indique la direccion de entrega a domicilio.', 'DIRECCION_REQUERIDA');
    }

    const fechaEntrega = textoONull(fecha_entrega);
    if (fechaEntrega && (!Number.isFinite(Date.parse(fechaEntrega)) || Date.parse(fechaEntrega) <= Date.now())) {
      throw crearError(400, 'La fecha y hora de entrega deben ser futuras.', 'FECHA_ENTREGA_INVALIDA');
    }

    const nombreContacto = textoONull(contacto_nombre);
    const telefonoContacto = textoONull(contacto_telefono);
    if (Boolean(nombreContacto) !== Boolean(telefonoContacto)) {
      throw crearError(400, 'Indique nombre y teléfono de contacto.', 'CONTACTO_INCOMPLETO');
    }
    const notaLibre = textoONull(nota_cliente);
    const notasCliente = nombreContacto && telefonoContacto
      ? [
          `Contacto para entrega: ${nombreContacto}; teléfono: ${telefonoContacto}`,
          notaLibre ? `Notas: ${notaLibre}` : null,
        ].filter(Boolean).join('\n')
      : notaLibre;
    if (notasCliente && notasCliente.length > 500) {
      throw crearError(400, 'El contacto y las notas exceden el límite de 500 caracteres.', 'NOTA_DEMASIADO_LARGA');
    }

    const pasteleria = await queryOne(
      "SELECT * FROM pastelerias WHERE id = ? AND estado = 'aprobada' LIMIT 1",
      [pasteleria_id]
    );
    if (!pasteleria) {
      throw crearError(404, 'La pasteleria seleccionada no esta disponible.', 'PASTELERIA_NO_DISPONIBLE');
    }
    if (pasteleria.tipo === 'comercial') {
      throw crearError(403, 'Este catálogo comercial es solo de referencia; no acepta pedidos desde CakeStore.', 'CATALOGO_SOLO_LECTURA');
    }

    const creado = await withTransaction(async (connection) => {
      const detalles = [];
      let subtotal = 0;

      for (const item of items) {
        const reserva = await reservarExistencias(
          connection,
          Number(item.producto_id),
          Number(item.cantidad)
        );
        if (reserva.pasteleriaId !== Number(pasteleria_id)) {
          throw crearError(
            400,
            'Todos los productos del pedido deben pertenecer a la misma pasteleria.',
            'PASTELERIA_MIXTA'
          );
        }
        const linea = reserva.precio * Number(item.cantidad);
        subtotal += linea;
        detalles.push({
          producto_id: reserva.productoId,
          nombre_producto: reserva.nombre,
          precio_unitario: reserva.precio,
          cantidad: Number(item.cantidad),
          subtotal: linea,
        });
      }

      const costoEnvio = tipo_entrega === 'domicilio' ? Number(pasteleria.envio_base) : 0;
      const total = subtotal + costoEnvio;
      const folio = generateFolio('CS');

      const [resultado] = await connection.execute(
        `INSERT INTO pedidos
           (folio, cliente_id, pasteleria_id, estado, tipo_entrega, subtotal, costo_envio, total,
            direccion_entrega, lat_entrega, lng_entrega, fecha_entrega, metodo_pago, nota_cliente,
            recordatorio_enviado)
         VALUES (?, ?, ?, 'pendiente', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          folio,
          req.user.id,
          Number(pasteleria_id),
          tipo_entrega,
          subtotal,
          costoEnvio,
          total,
          textoONull(direccion_entrega),
          toFloat(lat_entrega),
          toFloat(lng_entrega),
          fechaEntrega
            ? `${fechaEntrega.replace('T', ' ')}${fechaEntrega.length === 16 ? ':00' : ''}`
            : null,
          metodo_pago,
          notasCliente,
          0,
        ]
      );

      for (const detalle of detalles) {
        await connection.execute(
          `INSERT INTO pedido_detalles
             (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad, subtotal)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            resultado.insertId,
            detalle.producto_id,
            detalle.nombre_producto,
            detalle.precio_unitario,
            detalle.cantidad,
            detalle.subtotal,
          ]
        );
      }

      return { id: resultado.insertId, folio, subtotal, costoEnvio, total, detalles };
    });

    // --- Avisos (fuera de la transaccion) -----------------------------
    const cliente = req.user;
    const vendedor = await queryOne('SELECT id, nombre, email FROM usuarios WHERE id = ?', [
      pasteleria.usuario_id,
    ]);

    await notificarEnApp({
      usuarioId: cliente.id,
      tipo: 'pedido_creado',
      titulo: `Pedido ${creado.folio} recibido`,
      mensaje: `Tu pedido en ${pasteleria.nombre} fue registrado con un total de $${creado.total.toFixed(2)} MXN.`,
      pedidoId: creado.id,
    });

    await encolarCorreo({
      usuarioId: cliente.id,
      email: cliente.email,
      tipo: 'pedido_creado',
      plantilla: plantillas.confirmacionPedido({
        nombre: cliente.nombre,
        folio: creado.folio,
        pasteleria: pasteleria.nombre,
        items: creado.detalles,
        total: creado.total,
        fechaEntrega: fecha_entrega,
        tipoEntrega: tipo_entrega,
      }),
      pedidoId: creado.id,
    });

    // Recordatorio programado 24 horas antes de la entrega (desde el backend).
    if (fechaEntrega) {
      const fechaProgramada = new Date(fechaEntrega);
      const programada = new Date(fechaProgramada.getTime() - 24 * 60 * 60 * 1000);
      await encolarCorreo({
        usuarioId: cliente.id,
        email: cliente.email,
        tipo: 'recordatorio_pedido',
        plantilla: plantillas.recordatorioEntrega({
          nombre: cliente.nombre,
          folio: creado.folio,
          titulo: `pedido ${creado.folio}`,
          pasteleria: pasteleria.nombre,
          fechaEntrega: fechaProgramada,
          esEncargo: false,
        }),
        pedidoId: creado.id,
        programadaPara: programada.getTime() > Date.now() ? programada : null,
      });
    }

    if (vendedor) {
      await notificarEnApp({
        usuarioId: vendedor.id,
        tipo: 'nuevo_pedido',
        titulo: `Nuevo pedido ${creado.folio}`,
        mensaje: `${cliente.nombre} realizo un pedido por $${creado.total.toFixed(2)} MXN.`,
        pedidoId: creado.id,
      });
      await encolarCorreo({
        usuarioId: vendedor.id,
        email: vendedor.email,
        tipo: 'nuevo_pedido',
        plantilla: plantillas.nuevoPedidoVendedor({
          nombre: vendedor.nombre,
          folio: creado.folio,
          items: creado.detalles,
          total: creado.total,
          cliente: cliente.nombre,
        }),
        pedidoId: creado.id,
      });
    }

    const pedidoCompleto = await obtenerPedidoCompleto(creado.id);
    return res.status(201).json({ mensaje: 'Pedido creado correctamente.', pedido: pedidoCompleto });
  })
);

/** GET /api/pedidos/mios */
router.get(
  '/mios',
  asyncHandler(async (req, res) => {
    if (req.user.rol === 'vendedor') {
      const pedidos = await query(
        `SELECT p.id, p.folio, p.estado, p.total, p.tipo_entrega, p.fecha_entrega, p.creado_en,
                u.nombre AS cliente
           FROM pedidos p
           JOIN usuarios u ON u.id = p.cliente_id
           JOIN pastelerias pa ON pa.id = p.pasteleria_id
          WHERE pa.usuario_id = ?
          ORDER BY p.creado_en DESC`,
        [req.user.id]
      );
      return res.json({ pedidos });
    }

    const pedidos = await query(
      `SELECT p.id, p.folio, p.estado, p.subtotal, p.costo_envio, p.total, p.tipo_entrega,
              p.fecha_entrega, p.creado_en, pa.id AS pasteleria_id, pa.nombre AS pasteleria,
              pa.slug AS pasteleria_slug,
              (SELECT COUNT(*) FROM pedido_detalles d WHERE d.pedido_id = p.id) AS productos
         FROM pedidos p
         JOIN pastelerias pa ON pa.id = p.pasteleria_id
        WHERE p.cliente_id = ?
        ORDER BY p.creado_en DESC`,
      [req.user.id]
    );
    return res.json({ pedidos });
  })
);

/** GET /api/pedidos/:id */
router.get(
  '/:id',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const pedido = await queryOne('SELECT * FROM pedidos WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!pedido) return res.status(404).json({ error: 'El pedido no existe.' });

    const pasteleria = await queryOne('SELECT usuario_id FROM pastelerias WHERE id = ?', [
      pedido.pasteleria_id,
    ]);
    const autorizado =
      req.user.rol === 'admin' ||
      pedido.cliente_id === req.user.id ||
      (pasteleria && pasteleria.usuario_id === req.user.id);

    if (!autorizado) {
      return res.status(403).json({ error: 'No tiene acceso a este pedido.' });
    }

    return res.json({ pedido: await obtenerPedidoCompleto(pedido.id) });
  })
);

/** POST /api/pedidos/:id/cancelar */
router.post(
  '/:id/cancelar',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const pedido = await queryOne('SELECT * FROM pedidos WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!pedido) return res.status(404).json({ error: 'El pedido no existe.' });

    const pasteleria = await queryOne('SELECT usuario_id FROM pastelerias WHERE id = ?', [
      pedido.pasteleria_id,
    ]);
    const esCliente = pedido.cliente_id === req.user.id;
    const esVendedor = pasteleria && pasteleria.usuario_id === req.user.id;

    if (!esCliente && !esVendedor && req.user.rol !== 'admin') {
      return res.status(403).json({ error: 'No tiene acceso a este pedido.' });
    }
    if (['entregado', 'cancelado'].includes(pedido.estado)) {
      return res.status(409).json({
        error: `El pedido ya esta ${pedido.estado} y no puede cancelarse.`,
      });
    }
    if (esCliente && !['pendiente', 'confirmado'].includes(pedido.estado)) {
      return res.status(409).json({
        error: 'El pedido ya esta en preparacion. Contacta a la pasteleria para cancelarlo.',
      });
    }

    await cambiarEstadoPedido(pedido, 'cancelado', textoONull(req.body?.motivo));
    return res.json({ mensaje: 'Pedido cancelado.', pedido: await obtenerPedidoCompleto(pedido.id) });
  })
);

export { ESTADOS_PEDIDO };
export default router;
