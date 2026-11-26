import { Router } from 'express';
import { body } from 'express-validator';
import { execute, query } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validar } from '../middleware/validate.js';
import { notificarEnApp } from '../services/notifications.js';
import { textoONull } from '../utils/helpers.js';

const router = Router();

/**
 * POST /api/contacto
 * Formulario del pie de pagina. Guarda el mensaje para que el administrador
 * lo revise desde el panel y avisa a los administradores dentro de la app.
 */
router.post(
  '/',
  [
    body('nombre').trim().isLength({ min: 3, max: 120 }).withMessage('Escriba su nombre.'),
    body('email').trim().isEmail().withMessage('Correo electronico invalido.').normalizeEmail(),
    body('asunto').optional({ nullable: true }).trim().isLength({ max: 160 }),
    body('mensaje').trim().isLength({ min: 10, max: 2000 }).withMessage('Escriba su mensaje (minimo 10 caracteres).'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const { nombre, email, asunto, mensaje } = req.body;

    const resultado = await execute(
      'INSERT INTO mensajes_contacto (nombre, email, asunto, mensaje) VALUES (?, ?, ?, ?)',
      [nombre, email, textoONull(asunto), mensaje]
    );

    const admins = await query("SELECT id FROM usuarios WHERE rol = 'admin' AND estado = 'activo'");
    for (const admin of admins) {
      await notificarEnApp({
        usuarioId: admin.id,
        tipo: 'mensaje_contacto',
        titulo: 'Nuevo mensaje de contacto',
        mensaje: `${nombre} (${email}): ${asunto || 'Sin asunto'}`,
      });
    }

    return res.status(201).json({
      mensaje: 'Gracias por escribirnos. Revisaremos tu mensaje y te contactaremos pronto.',
      id: resultado.insertId,
    });
  })
);

export default router;
