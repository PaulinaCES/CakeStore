import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import { execute, query, queryOne } from '../config/db.js';
import { validar } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { usuarioPublico } from '../utils/serializers.js';
import { textoONull, toFloat } from '../utils/helpers.js';

const router = Router();

router.use(requireAuth);

/** PUT /api/usuarios/perfil */
router.put(
  '/perfil',
  [
    body('nombre').optional().trim().isLength({ min: 3, max: 120 }),
    body('telefono').optional({ nullable: true }).trim().isLength({ max: 30 }),
    body('acepta_correos').optional().isBoolean().toBoolean(),
    body('lat').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
    body('lng').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const { nombre, telefono, calle, colonia, municipio, estado_geo, codigo_postal, acepta_correos, lat, lng } = req.body;

    await execute(
      `UPDATE usuarios SET
         nombre = COALESCE(?, nombre),
         telefono = COALESCE(?, telefono),
         calle = COALESCE(?, calle),
         colonia = COALESCE(?, colonia),
         municipio = COALESCE(?, municipio),
         estado_geo = COALESCE(?, estado_geo),
         codigo_postal = COALESCE(?, codigo_postal),
         acepta_correos = COALESCE(?, acepta_correos),
         lat = COALESCE(?, lat),
         lng = COALESCE(?, lng)
       WHERE id = ?`,
      [
        textoONull(nombre),
        textoONull(telefono),
        textoONull(calle),
        textoONull(colonia),
        textoONull(municipio),
        textoONull(estado_geo),
        textoONull(codigo_postal),
        acepta_correos === undefined ? null : acepta_correos ? 1 : 0,
        toFloat(lat),
        toFloat(lng),
        req.user.id,
      ]
    );

    const usuario = await queryOne('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
    return res.json({ mensaje: 'Perfil actualizado.', usuario: usuarioPublico(usuario) });
  })
);

/** PUT /api/usuarios/password */
router.put(
  '/password',
  [
    body('password_actual').notEmpty().withMessage('Escriba su contrasena actual.'),
    body('password_nueva').isLength({ min: 8, max: 72 }).withMessage('La nueva contrasena debe tener al menos 8 caracteres.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const { password_actual, password_nueva } = req.body;
    const usuario = await queryOne('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);

    const coincide = await bcrypt.compare(password_actual, usuario.password_hash);
    if (!coincide) {
      return res.status(401).json({ error: 'La contrasena actual no es correcta.' });
    }

    const hash = await bcrypt.hash(password_nueva, 10);
    await execute('UPDATE usuarios SET password_hash = ? WHERE id = ?', [hash, req.user.id]);

    return res.json({ mensaje: 'Contrasena actualizada correctamente.' });
  })
);

/** PUT /api/usuarios/ubicacion (guarda la ubicacion autorizada por el usuario) */
router.put(
  '/ubicacion',
  [
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('Latitud invalida.'),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('Longitud invalida.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const lat = toFloat(req.body.lat);
    const lng = toFloat(req.body.lng);
    await execute('UPDATE usuarios SET lat = ?, lng = ? WHERE id = ?', [lat, lng, req.user.id]);
    return res.json({ mensaje: 'Ubicacion guardada.', lat, lng });
  })
);

/** GET /api/usuarios/mis-resenas */
router.get(
  '/mis-resenas',
  asyncHandler(async (req, res) => {
    const resenas = await query(
      `SELECT r.id, r.calificacion, r.comentario, r.estado, r.tipo, r.creado_en,
              r.pasteleria_id, pa.nombre AS pasteleria, pa.slug AS pasteleria_slug
         FROM resenas r
         JOIN pastelerias pa ON pa.id = r.pasteleria_id
        WHERE r.autor_id = ?
        ORDER BY r.creado_en DESC`,
      [req.user.id]
    );
    return res.json({ resenas });
  })
);

/** GET /api/usuarios/pedidos-por-calificar (pedidos y encargos vencidos sin resena) */
router.get(
  '/pedidos-por-calificar',
  asyncHandler(async (req, res) => {
    const pedidos = await query(
      `SELECT 'pedido' AS tipo, p.id, p.folio, p.total, p.fecha_entrega,
              pa.id AS pasteleria_id, pa.nombre AS pasteleria, p.estado,
              (SELECT GROUP_CONCAT(d.nombre_producto ORDER BY d.id SEPARATOR ', ')
                 FROM pedido_detalles d WHERE d.pedido_id = p.id) AS contratado
         FROM pedidos p
         JOIN pastelerias pa ON pa.id = p.pasteleria_id
        WHERE p.cliente_id = ?
          AND (p.estado = 'entregado'
            OR (p.estado <> 'cancelado' AND p.fecha_entrega IS NOT NULL AND p.fecha_entrega <= NOW()))
          AND NOT EXISTS (SELECT 1 FROM resenas r WHERE r.pedido_id = p.id AND r.autor_id = ?)
       UNION ALL
       SELECT 'encargo' AS tipo, e.id, e.folio, e.total, e.fecha_entrega,
              pa.id AS pasteleria_id, pa.nombre AS pasteleria, e.estado, e.titulo AS contratado
         FROM encargos e
         JOIN pastelerias pa ON pa.id = e.pasteleria_id
        WHERE e.cliente_id = ?
          AND (e.estado = 'entregado'
            OR (e.estado <> 'cancelado' AND e.fecha_entrega <= NOW()))
          AND NOT EXISTS (SELECT 1 FROM resenas r WHERE r.encargo_id = e.id AND r.autor_id = ?)
        ORDER BY fecha_entrega DESC`,
      [req.user.id, req.user.id, req.user.id, req.user.id]
    );
    return res.json({ pedidos });
  })
);

export default router;
