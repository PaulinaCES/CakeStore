import { Router } from 'express';
import { body, param } from 'express-validator';
import { execute, query, queryOne } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validar } from '../middleware/validate.js';
import { crearError, etiquetaEstado } from '../middleware/error.js';
import { encolarCorreo, notificarEnApp } from '../services/notifications.js';
import { plantillas } from '../services/mailer.js';
import { generateFolio, toFloat, toInt, textoONull } from '../utils/helpers.js';

const router = Router();

/** Encargo completo con informacion de la pasteleria. */
export async function obtenerEncargoCompleto(id) {
  const encargo = await queryOne(
    `SELECT e.*, pa.nombre AS pasteleria, pa.slug AS pasteleria_slug, pa.telefono AS pasteleria_telefono,
            pr.nombre AS producto
       FROM encargos e
       JOIN pastelerias pa ON pa.id = e.pasteleria_id
       LEFT JOIN productos pr ON pr.id = e.producto_id
      WHERE e.id = ? LIMIT 1`,
    [id]
  );
  if (!encargo) return null;
  return {
    ...encargo,
    total: Number(encargo.total),
    anticipo: Number(encargo.anticipo),
    saldo: Number(encargo.saldo),
    etiqueta_estado: etiquetaEstado(encargo.estado),
  };
}

router.use(requireAuth);

/**
 * POST /api/encargos
 * Solicitud de pastel personalizado hecha por un cliente.
 */
router.post(
  '/',
  requireRole('cliente'),
  [
    body('pasteleria_id').isInt({ min: 1 }).withMessage('Seleccione una pasteleria.'),
    body('titulo').trim().isLength({ min: 3, max: 160 }).withMessage('Escriba un titulo para el encargo.'),
    body('fecha_entrega').isISO8601().withMessage('Indique una fecha y hora de entrega validas.'),
    body('descripcion_diseno').optional({ nullable: true }).trim().isLength({ max: 2000 }),
    body('porciones').optional({ nullable: true }).isInt({ min: 1, max: 500 }),
    body('cliente_email').optional().isEmail().normalizeEmail(),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const {
      pasteleria_id,
      producto_id,
      titulo,
      descripcion_diseno,
      sabor,
      porciones,
      fecha_entrega,
      tipo_pastel,
      tamano,
      relleno,
      texto_pastel,
      referencias_url,
      cliente_nombre,
      cliente_email,
      cliente_telefono,
      observaciones,
    } = req.body;

    const pasteleria = await queryOne(
      "SELECT * FROM pastelerias WHERE id = ? AND estado = 'aprobada' LIMIT 1",
      [pasteleria_id]
    );
    if (!pasteleria) {
      throw crearError(404, 'La pasteleria seleccionada no esta disponible.', 'PASTELERIA_NO_DISPONIBLE');
    }
    if (pasteleria.tipo === 'comercial') {
      throw crearError(403, 'Este catálogo comercial es solo de referencia; no acepta encargos desde CakeStore.', 'CATALOGO_SOLO_LECTURA');
    }
    if (Number(pasteleria.acepta_encargos) !== 1) {
      throw crearError(409, 'Esta pasteleria no acepta encargos especiales por ahora.', 'ENCARGOS_NO_ACEPTADOS');
    }

    const fechaEntrega = new Date(fecha_entrega);
    if (Number.isNaN(fechaEntrega.getTime()) || fechaEntrega.getTime() < Date.now()) {
      throw crearError(400, 'La fecha de entrega debe ser posterior al momento actual.', 'FECHA_INVALIDA');
    }

    const totalNumero = 0;
    const anticipoNumero = 0;
    const folio = generateFolio('ENC');

    const resultado = await execute(
      `INSERT INTO encargos
         (folio, cliente_id, pasteleria_id, cliente_nombre, cliente_email, cliente_telefono, producto_id,
          titulo, descripcion_diseno, sabor, tipo_pastel, tamano, relleno, texto_pastel, referencias_url,
          porciones, fecha_entrega, estado, observaciones, total, anticipo, saldo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'recibido', ?, ?, ?, ?)`,
      [
        folio,
        req.user.id,
        Number(pasteleria_id),
        textoONull(cliente_nombre) ?? req.user.nombre,
        req.user.email,
        textoONull(cliente_telefono),
        toInt(producto_id) ?? null,
        titulo,
        textoONull(descripcion_diseno),
        textoONull(sabor),
        textoONull(tipo_pastel),
        textoONull(tamano),
        textoONull(relleno),
        textoONull(texto_pastel),
        textoONull(referencias_url),
        toInt(porciones) ?? null,
        fechaEntrega,
        textoONull(observaciones),
        totalNumero,
        anticipoNumero,
        totalNumero - anticipoNumero,
      ]
    );

    const encargo = await obtenerEncargoCompleto(resultado.insertId);

    // Aviso al vendedor
    const vendedor = await queryOne('SELECT id, nombre, email FROM usuarios WHERE id = ?', [
      pasteleria.usuario_id,
    ]);
    if (vendedor) {
      await notificarEnApp({
        usuarioId: vendedor.id,
        tipo: 'nuevo_encargo',
        titulo: `Nuevo encargo ${folio}`,
        mensaje: `${encargo.cliente_nombre} solicito "${titulo}".`,
        encargoId: encargo.id,
      });
      await encolarCorreo({
        usuarioId: vendedor.id,
        email: vendedor.email,
        tipo: 'nuevo_encargo',
        plantilla: plantillas.nuevoEncargoVendedor({
          nombre: vendedor.nombre,
          folio,
          titulo,
          cliente: encargo.cliente_nombre,
          fechaEntrega,
        }),
        encargoId: encargo.id,
      });
    }

    // Confirmacion al cliente
    await notificarEnApp({
      usuarioId: req.user.id,
      tipo: 'encargo_creado',
      titulo: `Encargo ${folio} recibido`,
      mensaje: `Tu solicitud "${titulo}" fue enviada a ${pasteleria.nombre}.`,
      encargoId: encargo.id,
    });
    await encolarCorreo({
      usuarioId: req.user.id,
      email: encargo.cliente_email,
      tipo: 'encargo_creado',
      plantilla: plantillas.confirmacionEncargo({
        nombre: req.user.nombre,
        folio,
        titulo,
        pasteleria: pasteleria.nombre,
        fechaEntrega,
        total: totalNumero,
        anticipo: anticipoNumero,
        saldo: totalNumero - anticipoNumero,
      }),
      encargoId: encargo.id,
    });

    // Recordatorio programado 24 h antes (lo envia el backend)
    const programada = new Date(fechaEntrega.getTime() - 24 * 60 * 60 * 1000);
    await encolarCorreo({
      usuarioId: req.user.id,
      email: encargo.cliente_email,
      tipo: 'recordatorio_encargo',
      plantilla: plantillas.recordatorioEntrega({
        nombre: req.user.nombre,
        folio,
        titulo,
        pasteleria: pasteleria.nombre,
        fechaEntrega,
        esEncargo: true,
      }),
      encargoId: encargo.id,
      programadaPara: programada.getTime() > Date.now() ? programada : null,
    });

    return res.status(201).json({ mensaje: 'Encargo registrado correctamente.', encargo });
  })
);

/** GET /api/encargos/mios */
router.get(
  '/mios',
  asyncHandler(async (req, res) => {
    const encargos = await query(
      `SELECT e.id, e.folio, e.titulo, e.estado, e.fecha_entrega, e.total, e.anticipo, e.saldo,
              e.creado_en, pa.id AS pasteleria_id, pa.nombre AS pasteleria, pa.slug AS pasteleria_slug
         FROM encargos e
         JOIN pastelerias pa ON pa.id = e.pasteleria_id
        WHERE e.cliente_id = ?
        ORDER BY e.fecha_entrega DESC`,
      [req.user.id]
    );
    return res.json({ encargos });
  })
);

/** GET /api/encargos/:id */
router.get(
  '/:id',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const encargo = await queryOne('SELECT * FROM encargos WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!encargo) return res.status(404).json({ error: 'El encargo no existe.' });

    const pasteleria = await queryOne('SELECT usuario_id FROM pastelerias WHERE id = ?', [
      encargo.pasteleria_id,
    ]);
    const autorizado =
      req.user.rol === 'admin' ||
      encargo.cliente_id === req.user.id ||
      (pasteleria && pasteleria.usuario_id === req.user.id);

    if (!autorizado) return res.status(403).json({ error: 'No tiene acceso a este encargo.' });

    return res.json({ encargo: await obtenerEncargoCompleto(encargo.id) });
  })
);

export default router;
