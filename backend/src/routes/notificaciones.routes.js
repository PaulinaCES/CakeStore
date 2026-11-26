import { Router } from 'express';
import { param, body } from 'express-validator';
import { execute, query, queryOne } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { validar } from '../middleware/validate.js';
import { crearError } from '../middleware/error.js';
import { paginacion, textoONull } from '../utils/helpers.js';

const router = Router();

router.use(requireAuth);

/**
 * GET /api/notificaciones?canal=app&leida=false&pagina=
 * Bandeja del usuario. Los correos programados se guardan con canal=email y
 * no se listan aqui (se gestionan desde el backend).
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { pagina, limite, offset } = paginacion(req.query, 20, 50);
    const condiciones = ['n.usuario_id = ?', "n.canal = 'app'"];
    const parametros = [req.user.id];

    if (textoONull(req.query.leida) !== null) {
      condiciones.push('n.leida = ?');
      parametros.push(req.query.leida === 'true' || req.query.leida === '1' ? 1 : 0);
    }

    const where = condiciones.join(' AND ');
    const notificaciones = await query(
      `SELECT n.id, n.tipo, n.titulo, n.mensaje, n.pedido_id, n.encargo_id, n.leida, n.creado_en
         FROM notificaciones n
        WHERE ${where}
        ORDER BY n.leida ASC, n.creado_en DESC
        LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );
    const { total } = await queryOne(
      `SELECT COUNT(*) AS total FROM notificaciones n WHERE ${where}`,
      parametros
    );

    return res.json({
      notificaciones: notificaciones.map((n) => ({ ...n, leida: Number(n.leida) === 1 })),
      paginacion: { total: Number(total), pagina, limite, total_paginas: Math.ceil(Number(total) / limite) },
    });
  })
);

/** GET /api/notificaciones/no-leidas */
router.get(
  '/no-leidas',
  asyncHandler(async (req, res) => {
    const { total } = await queryOne(
      "SELECT COUNT(*) AS total FROM notificaciones WHERE usuario_id = ? AND canal = 'app' AND leida = 0",
      [req.user.id]
    );
    return res.json({ no_leidas: Number(total) });
  })
);

/** PUT /api/notificaciones/leer-todas */
router.put(
  '/leer-todas',
  asyncHandler(async (req, res) => {
    const resultado = await execute(
      "UPDATE notificaciones SET leida = 1 WHERE usuario_id = ? AND canal = 'app' AND leida = 0",
      [req.user.id]
    );
    return res.json({ mensaje: 'Notificaciones marcadas como leidas.', actualizadas: resultado.affectedRows });
  })
);

/** PUT /api/notificaciones/:id/leida */
router.put(
  '/:id/leida',
  [
    param('id').isInt({ min: 1 }),
    body('leida').optional().isBoolean().toBoolean(),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const notificacion = await queryOne(
      'SELECT id FROM notificaciones WHERE id = ? AND usuario_id = ? LIMIT 1',
      [Number(req.params.id), req.user.id]
    );
    if (!notificacion) throw crearError(404, 'La notificacion no existe.');

    const leida = req.body.leida === undefined ? 1 : req.body.leida ? 1 : 0;
    await execute('UPDATE notificaciones SET leida = ? WHERE id = ?', [leida, notificacion.id]);
    return res.json({ mensaje: 'Notificacion actualizada.' });
  })
);

/** DELETE /api/notificaciones/:id */
router.delete(
  '/:id',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const notificacion = await queryOne(
      'SELECT id FROM notificaciones WHERE id = ? AND usuario_id = ? LIMIT 1',
      [Number(req.params.id), req.user.id]
    );
    if (!notificacion) throw crearError(404, 'La notificacion no existe.');

    await execute('DELETE FROM notificaciones WHERE id = ?', [notificacion.id]);
    return res.json({ mensaje: 'Notificacion eliminada.' });
  })
);

export default router;
