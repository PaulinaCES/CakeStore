import { Router } from 'express';
import { body, param } from 'express-validator';
import { execute, query, queryOne, withTransaction } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validar } from '../middleware/validate.js';
import { crearError } from '../middleware/error.js';
import { recalcularCalificacion } from '../services/ratings.js';
import { paginacion, textoONull } from '../utils/helpers.js';

const router = Router();

/** GET /api/resenas?pasteleria_id=&pagina= (solo resenas aprobadas) */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { pagina, limite, offset } = paginacion(req.query, 10, 40);
    const pasteleriaId = Number(req.query.pasteleria_id) || null;

    const condiciones = ["r.estado = 'aprobada'", "r.tipo = 'cliente_a_pasteleria'"];
    const parametros = [];
    if (pasteleriaId) {
      condiciones.push('r.pasteleria_id = ?');
      parametros.push(pasteleriaId);
    }
    const where = condiciones.join(' AND ');

    const resenas = await query(
      `SELECT r.id, r.calificacion, r.comentario, r.respuesta_vendedor, r.creado_en, r.verificada,
              u.nombre AS autor, pa.id AS pasteleria_id, pa.nombre AS pasteleria, pa.slug AS pasteleria_slug
         FROM resenas r
         JOIN usuarios u ON u.id = r.autor_id
         JOIN pastelerias pa ON pa.id = r.pasteleria_id
        WHERE ${where}
        ORDER BY r.creado_en DESC
        LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );

    const { total } = await queryOne(`SELECT COUNT(*) AS total FROM resenas r WHERE ${where}`, parametros);

    return res.json({
      resenas,
      paginacion: { total: Number(total), pagina, limite, total_paginas: Math.ceil(Number(total) / limite) },
    });
  })
);

/**
 * POST /api/resenas
 * La compra debe estar marcada como entregada o haber pasado su fecha de entrega.
 */
router.post(
  '/',
  requireAuth,
  requireRole('cliente'),
  [
    body('pedido_id').optional({ nullable: true }).isInt({ min: 1 }),
    body('encargo_id').optional({ nullable: true }).isInt({ min: 1 }),
    body('calificacion').isInt({ min: 1, max: 5 }).withMessage('La calificacion debe ser de 1 a 5.'),
    body('comentario').optional({ nullable: true }).trim().isLength({ max: 600 }),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const pedidoId = req.body.pedido_id == null ? null : Number(req.body.pedido_id);
    const encargoId = req.body.encargo_id == null ? null : Number(req.body.encargo_id);
    if (Boolean(pedidoId) === Boolean(encargoId)) {
      throw crearError(400, 'Indique exactamente un pedido o un encargo para calificar.');
    }

    const tablaCompra = pedidoId ? 'pedidos' : 'encargos';
    const columnaCompra = pedidoId ? 'pedido_id' : 'encargo_id';
    const idCompra = pedidoId ?? encargoId;
    let resultado;
    try {
      resultado = await withTransaction(async (connection) => {
        const [compras] = await connection.execute(
          `SELECT *,
                  (${pedidoId ? 'fecha_entrega IS NOT NULL AND ' : ''}fecha_entrega <= NOW()) AS fecha_vencida
             FROM ${tablaCompra}
            WHERE id = ?
            FOR UPDATE`,
          [idCompra]
        );
        const compra = compras[0];
        if (!compra) throw crearError(404, 'La compra indicada no existe.');
        if (Number(compra.cliente_id) !== Number(req.user.id)) {
          throw crearError(403, 'Solo puede calificar sus propias compras.');
        }
        if (
          compra.estado === 'cancelado' ||
          (compra.estado !== 'entregado' && Number(compra.fecha_vencida) !== 1)
        ) {
          throw crearError(
            409,
            'Solo puede calificar compras entregadas o cuya fecha de entrega ya paso.',
            'COMPRA_NO_ENTREGADA'
          );
        }

        const [existentes] = await connection.execute(
          `SELECT id FROM resenas WHERE ${columnaCompra} = ? AND autor_id = ? LIMIT 1 FOR UPDATE`,
          [idCompra, req.user.id]
        );
        if (existentes.length > 0) throw crearError(409, 'Ya califico esta compra.');

        const [insertada] = await connection.execute(
          `INSERT INTO resenas
           (pasteleria_id, autor_id, pedido_id, encargo_id, tipo, calificacion, comentario, estado, verificada)
           VALUES (?, ?, ?, ?, 'cliente_a_pasteleria', ?, ?, 'pendiente', 1)`,
          [
            compra.pasteleria_id,
            req.user.id,
            pedidoId,
            encargoId,
            req.body.calificacion,
            textoONull(req.body.comentario),
          ]
        );
        return insertada;
      });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') throw crearError(409, 'Ya califico esta compra.');
      throw error;
    }

    return res.status(201).json({
      mensaje: 'Gracias. Tu resena quedo registrada y sera revisada por moderacion.',
      resena_id: resultado.insertId,
    });
  })
);

/**
 * POST /api/resenas/:id/responder
 * El vendedor dueno de la pasteleria responde publicamente a una resena.
 */
router.post(
  '/:id/responder',
  requireAuth,
  requireRole('vendedor'),
  [
    param('id').isInt({ min: 1 }),
    body('respuesta').trim().isLength({ min: 3, max: 600 }).withMessage('Escriba una respuesta breve.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const resena = await queryOne('SELECT * FROM resenas WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!resena) throw crearError(404, 'La resena no existe.');

    const pasteleria = await queryOne(
      'SELECT id FROM pastelerias WHERE usuario_id = ? AND id = ? LIMIT 1',
      [req.user.id, resena.pasteleria_id]
    );
    if (!pasteleria) throw crearError(403, 'Solo puede responder resenas de su propia pasteleria.');

    await execute('UPDATE resenas SET respuesta_vendedor = ? WHERE id = ?', [
      req.body.respuesta,
      resena.id,
    ]);
    await recalcularCalificacion(resena.pasteleria_id);

    return res.json({ mensaje: 'Respuesta publicada.' });
  })
);

export default router;
