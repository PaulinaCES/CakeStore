import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import { execute, queryOne } from '../config/db.js';
import { validar } from '../middleware/validate.js';
import { firmarToken, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { usuarioPublico } from '../utils/serializers.js';
import { plantillas } from '../services/mailer.js';
import { encolarCorreo } from '../services/notifications.js';

const router = Router();

const REGLAS_REGISTRO = [
  body('nombre').trim().isLength({ min: 3, max: 120 }).withMessage('El nombre debe tener entre 3 y 120 caracteres.'),
  body('email').trim().isEmail().withMessage('Correo electronico invalido.').normalizeEmail(),
  body('password')
    .isLength({ min: 8, max: 72 })
    .withMessage('La contrasena debe tener al menos 8 caracteres.'),
  body('telefono').optional().trim().isLength({ max: 30 }),
  body('rol').optional().isIn(['cliente', 'vendedor']).withMessage('Rol no permitido.'),
];

/** POST /api/auth/registro */
router.post(
  '/registro',
  REGLAS_REGISTRO,
  validar,
  asyncHandler(async (req, res) => {
    const { nombre, email, password, telefono, rol = 'cliente' } = req.body;

    const existente = await queryOne('SELECT id FROM usuarios WHERE email = ? LIMIT 1', [email]);
    if (existente) {
      return res.status(409).json({ error: 'Ya existe una cuenta registrada con ese correo.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const resultado = await execute(
      `INSERT INTO usuarios (nombre, email, password_hash, telefono, rol, estado)
       VALUES (?, ?, ?, ?, ?, 'activo')`,
      [nombre, email, hash, telefono ?? null, rol]
    );

    const usuario = await queryOne('SELECT * FROM usuarios WHERE id = ?', [resultado.insertId]);

    const plantilla = plantillas.bienvenida({ nombre: usuario.nombre, rol: usuario.rol });
    await encolarCorreo({
      usuarioId: usuario.id,
      email: usuario.email,
      tipo: 'bienvenida',
      plantilla,
    });

    return res.status(201).json({
      mensaje: 'Cuenta creada correctamente.',
      token: firmarToken(usuario),
      usuario: usuarioPublico(usuario),
    });
  })
);

/** POST /api/auth/login */
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Correo electronico invalido.').normalizeEmail(),
    body('password').notEmpty().withMessage('Escriba su contrasena.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const usuario = await queryOne('SELECT * FROM usuarios WHERE email = ? LIMIT 1', [email]);

    if (!usuario) {
      return res.status(401).json({ error: 'Correo o contrasena incorrectos.' });
    }
    const coincide = await bcrypt.compare(password, usuario.password_hash);
    if (!coincide) {
      return res.status(401).json({ error: 'Correo o contrasena incorrectos.' });
    }
    if (usuario.estado !== 'activo') {
      return res.status(403).json({ error: 'Su cuenta esta suspendida. Contacte al administrador.' });
    }

    await execute('UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?', [usuario.id]);

    return res.json({
      mensaje: 'Sesion iniciada.',
      token: firmarToken(usuario),
      usuario: usuarioPublico(usuario),
    });
  })
);

/** GET /api/auth/perfil */
router.get(
  '/perfil',
  requireAuth,
  asyncHandler(async (req, res) => {
    const usuario = await queryOne('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
    const { total_pedidos } = await queryOne(
      'SELECT COUNT(*) AS total_pedidos FROM pedidos WHERE cliente_id = ?',
      [req.user.id]
    );
    const { total_encargos } = await queryOne(
      'SELECT COUNT(*) AS total_encargos FROM encargos WHERE cliente_id = ?',
      [req.user.id]
    );
    const { no_leidas } = await queryOne(
      'SELECT COUNT(*) AS no_leidas FROM notificaciones WHERE usuario_id = ? AND canal = ? AND leida = 0',
      [req.user.id, 'app']
    );

    let pasteleria = null;
    if (usuario.rol === 'vendedor') {
      pasteleria = await queryOne(
        `SELECT id, nombre, slug, estado, calificacion_promedio, total_resenas, acepta_encargos
           FROM pastelerias WHERE usuario_id = ? LIMIT 1`,
        [req.user.id]
      );
    }

    return res.json({
      usuario: usuarioPublico(usuario),
      resumen: {
        total_pedidos,
        total_encargos: usuario.rol === 'vendedor' ? undefined : total_encargos,
        notificaciones_no_leidas: no_leidas,
      },
      pasteleria,
    });
  })
);

/** POST /api/auth/logout (informativo: el token se descarta en el cliente) */
router.post('/logout', requireAuth, (_req, res) => {
  res.json({ mensaje: 'Sesion cerrada.' });
});

export default router;
