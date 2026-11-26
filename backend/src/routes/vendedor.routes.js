import { Router } from 'express';
import { body, param } from 'express-validator';
import { execute, query, queryOne, withTransaction } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validar } from '../middleware/validate.js';
import { crearError, etiquetaEstado } from '../middleware/error.js';
import { cargarMiPasteleria } from '../middleware/seller.js';
import { recalcularCalificacion } from '../services/ratings.js';
import { cambiarEstadoPedido, obtenerPedidoCompleto } from '../services/orders.js';
import { encolarCorreo, notificarEnApp } from '../services/notifications.js';
import { plantillas } from '../services/mailer.js';
import { obtenerEncargoCompleto } from './encargos.routes.js';
import { subirImagen, urlDeArchivo } from '../middleware/upload.js';
import {
  generateFolio,
  slugify,
  textoONull,
  toFloat,
  toInt,
  calcularDisponibilidad,
  horaCorta,
} from '../utils/helpers.js';

const router = Router();

router.use(requireAuth, requireRole('vendedor'));

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

async function slugProductoUnico(pasteleriaId, nombre, excluirId = null) {
  const base = slugify(nombre) || 'producto';
  let slug = base;
  let intento = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const fila = excluirId
      ? await queryOne('SELECT id FROM productos WHERE pasteleria_id = ? AND slug = ? AND id <> ? LIMIT 1', [
          pasteleriaId,
          slug,
          excluirId,
        ])
      : await queryOne('SELECT id FROM productos WHERE pasteleria_id = ? AND slug = ? LIMIT 1', [
          pasteleriaId,
          slug,
        ]);
    if (!fila) return slug;
    slug = `${base}-${intento}`;
    intento += 1;
  }
}

/** Acepta un id numerico o un nombre libre (lo crea si no existe). */
async function resolverIngrediente(valor) {
  const comoNumero = Number(valor);
  if (Number.isInteger(comoNumero) && comoNumero > 0 && String(valor).trim() === String(comoNumero)) {
    return comoNumero;
  }
  const nombre = String(valor).trim();
  if (!nombre) return null;
  const slug = slugify(nombre);
  const existente = await queryOne('SELECT id FROM ingredientes WHERE slug = ? LIMIT 1', [slug]);
  if (existente) return existente.id;
  const resultado = await execute('INSERT INTO ingredientes (nombre, slug) VALUES (?, ?)', [nombre, slug]);
  return resultado.insertId;
}

/**
 * Guarda ingredientes y alergenos de un producto. Los alergenos se completan
 * automaticamente a partir de los ingredientes que los contienen.
 */
async function guardarIngredientesYAlergenos(productoId, ingredientes = [], alergenos = []) {
  await execute('DELETE FROM producto_ingredientes WHERE producto_id = ?', [productoId]);
  await execute('DELETE FROM producto_alergenos WHERE producto_id = ?', [productoId]);

  for (const valor of ingredientes) {
    const ingredienteId = await resolverIngrediente(valor);
    if (ingredienteId) {
      await execute(
        'INSERT IGNORE INTO producto_ingredientes (producto_id, ingrediente_id) VALUES (?, ?)',
        [productoId, ingredienteId]
      );
    }
  }

  for (const valor of alergenos) {
    const alergenoId = toInt(valor);
    if (alergenoId) {
      await execute('INSERT IGNORE INTO producto_alergenos (producto_id, alergeno_id) VALUES (?, ?)', [
        productoId,
        alergenoId,
      ]);
    }
  }

  // Alergenos derivados de los ingredientes (no se inventan: salen del catalogo)
  await execute(
    `INSERT IGNORE INTO producto_alergenos (producto_id, alergeno_id)
     SELECT DISTINCT pi.producto_id, i.alergeno_id
       FROM producto_ingredientes pi
       JOIN ingredientes i ON i.id = pi.ingrediente_id
      WHERE pi.producto_id = ? AND i.alergeno_id IS NOT NULL`,
    [productoId]
  );
}

function calcularSaldo(total, anticipo) {
  return Math.max(0, Number(total) - Number(anticipo));
}

/* ------------------------------------------------------------------ */
/* Resumen del panel                                                   */
/* ------------------------------------------------------------------ */

router.get(
  '/resumen',
  cargarMiPasteleria,
  asyncHandler(async (req, res) => {
    const pasteleriaId = req.pasteleria.id;

    const { total_productos } = await queryOne(
      'SELECT COUNT(*) AS total_productos FROM productos WHERE pasteleria_id = ?',
      [pasteleriaId]
    );
    const estadosProductos = await query(
      `SELECT
         SUM(pr.estado = 'publicado' AND i.existencias > i.minimo_alerta) AS disponibles,
         SUM(pr.estado = 'publicado' AND i.existencias > 0 AND i.existencias <= i.minimo_alerta) AS ultimas_piezas,
         SUM(i.existencias <= 0) AS agotados,
         SUM(pr.es_destacado = 1) AS destacados
       FROM productos pr JOIN inventario i ON i.producto_id = pr.id
      WHERE pr.pasteleria_id = ?`,
      [pasteleriaId]
    );

    const pedidosPorEstado = await query(
      `SELECT estado, COUNT(*) AS total FROM pedidos WHERE pasteleria_id = ? GROUP BY estado`,
      [pasteleriaId]
    );

    const { ventas_mes } = await queryOne(
      `SELECT COALESCE(SUM(total), 0) AS ventas_mes
         FROM pedidos
        WHERE pasteleria_id = ?
          AND estado = 'entregado'
          AND YEAR(creado_en) = YEAR(NOW()) AND MONTH(creado_en) = MONTH(NOW())`,
      [pasteleriaId]
    );

    const { ventas_totales } = await queryOne(
      `SELECT COALESCE(SUM(total), 0) AS ventas_totales FROM pedidos WHERE pasteleria_id = ? AND estado = 'entregado'`,
      [pasteleriaId]
    );

    const encargosProximos = await query(
      `SELECT id, folio, titulo, cliente_nombre, fecha_entrega, estado, total, anticipo, saldo
         FROM encargos
        WHERE pasteleria_id = ?
          AND estado NOT IN ('entregado', 'cancelado')
          AND fecha_entrega >= NOW()
        ORDER BY fecha_entrega ASC
        LIMIT 5`,
      [pasteleriaId]
    );

    const { resenas_pendientes } = await queryOne(
      `SELECT COUNT(*) AS resenas_pendientes FROM resenas WHERE pasteleria_id = ? AND estado = 'pendiente'`,
      [pasteleriaId]
    );

    const ultimosPedidos = await query(
      `SELECT p.id, p.folio, p.estado, p.total, p.creado_en, u.nombre AS cliente
         FROM pedidos p JOIN usuarios u ON u.id = p.cliente_id
        WHERE p.pasteleria_id = ?
        ORDER BY p.creado_en DESC LIMIT 5`,
      [pasteleriaId]
    );

    return res.json({
      pasteleria: {
        id: req.pasteleria.id,
        nombre: req.pasteleria.nombre,
        slug: req.pasteleria.slug,
        estado: req.pasteleria.estado,
        calificacion_promedio: Number(req.pasteleria.calificacion_promedio),
        total_resenas: Number(req.pasteleria.total_resenas),
      },
      productos: {
        total: Number(total_productos),
        disponibles: Number(estadosProductos[0]?.disponibles ?? 0),
        ultimas_piezas: Number(estadosProductos[0]?.ultimas_piezas ?? 0),
        agotados: Number(estadosProductos[0]?.agotados ?? 0),
        destacados: Number(estadosProductos[0]?.destacados ?? 0),
      },
      pedidos_por_estado: pedidosPorEstado.map((fila) => ({
        estado: fila.estado,
        etiqueta: etiquetaEstado(fila.estado),
        total: Number(fila.total),
      })),
      ventas_mes: Number(ventas_mes),
      ventas_totales: Number(ventas_totales),
      encargos_proximos: encargosProximos,
      resenas_pendientes: Number(resenas_pendientes),
      ultimos_pedidos: ultimosPedidos,
    });
  })
);

/* ------------------------------------------------------------------ */
/* Mi pasteleria                                                       */
/* ------------------------------------------------------------------ */

/** POST /api/vendedor/pasteleria */
router.post(
  '/pasteleria',
  [
    body('nombre').trim().isLength({ min: 3, max: 160 }).withMessage('Escriba el nombre del negocio.'),
    body('tipo').isIn(['comercial', 'independiente']).withMessage('Indique el tipo de pasteleria.'),
    body('lat').optional({ nullable: true }).isFloat({ min: -90, max: 90 }).withMessage('Latitud invalida.'),
    body('lng').optional({ nullable: true }).isFloat({ min: -180, max: 180 }).withMessage('Longitud invalida.'),
    body('municipio').trim().notEmpty().withMessage('Escriba el municipio.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const latitud = toFloat(req.body.lat);
    const longitud = toFloat(req.body.lng);
    if ((latitud === null) !== (longitud === null)) {
      throw crearError(400, 'Indique latitud y longitud juntas, o deje ambas vacias.', 'UBICACION_INCOMPLETA');
    }

    const existente = await queryOne('SELECT id FROM pastelerias WHERE usuario_id = ? LIMIT 1', [
      req.user.id,
    ]);
    if (existente) {
      throw crearError(409, 'Ya tiene una pasteleria registrada. Use la opcion de editar.', 'PASTELERIA_EXISTE');
    }

    const {
      nombre,
      descripcion,
      tipo,
      telefono,
      whatsapp,
      email,
      sitio_web,
      calle,
      numero,
      colonia,
      municipio,
      estado_geo,
      codigo_postal,
      lat,
      lng,
      logo_url,
      portada_url,
      tiempo_preparacion_min,
      envio_base,
      acepta_encargos,
    } = req.body;

    const slugBase = slugify(nombre) || `pasteleria-${req.user.id}`;
    let slug = slugBase;
    let intento = 2;
    // eslint-disable-next-line no-constant-condition
    while (await queryOne('SELECT id FROM pastelerias WHERE slug = ? LIMIT 1', [slug])) {
      slug = `${slugBase}-${intento}`;
      intento += 1;
    }

    const resultado = await execute(
      `INSERT INTO pastelerias
         (usuario_id, nombre, slug, descripcion, tipo, telefono, whatsapp, email, sitio_web,
          calle, numero, colonia, municipio, estado_geo, codigo_postal, lat, lng,
          logo_url, portada_url, estado, tiempo_preparacion_min, envio_base, acepta_encargos)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?, ?)`,
      [
        req.user.id,
        nombre,
        slug,
        textoONull(descripcion),
        tipo,
        textoONull(telefono),
        textoONull(whatsapp),
        textoONull(email) ?? req.user.email,
        textoONull(sitio_web),
        textoONull(calle),
        textoONull(numero),
        textoONull(colonia),
        municipio,
        textoONull(estado_geo),
        textoONull(codigo_postal),
        latitud,
        longitud,
        textoONull(logo_url),
        textoONull(portada_url),
        toInt(tiempo_preparacion_min) ?? 60,
        toFloat(envio_base, 0),
        acepta_encargos === undefined ? 1 : acepta_encargos ? 1 : 0,
      ]
    );

    // Horario por defecto (lunes a sabado 10:00-20:00, domingo cerrado)
    for (let dia = 0; dia <= 6; dia += 1) {
      await execute(
        `INSERT INTO horarios_pasteleria (pasteleria_id, dia_semana, abre, cierra, cerrado)
         VALUES (?, ?, ?, ?, ?)`,
        [resultado.insertId, dia, dia === 0 ? null : '10:00:00', dia === 0 ? null : '20:00:00', dia === 0 ? 1 : 0]
      );
    }

    // Aviso al administrador
    const admins = await query("SELECT id, nombre, email FROM usuarios WHERE rol = 'admin' AND estado = 'activo'");
    for (const admin of admins) {
      await notificarEnApp({
        usuarioId: admin.id,
        tipo: 'pasteleria_pendiente',
        titulo: 'Nueva pasteleria por aprobar',
        mensaje: `${nombre} solicito su registro en CakeStore.`,
      });
    }

    return res.status(201).json({
      mensaje: 'Pasteleria registrada. Queda pendiente de aprobacion por el administrador.',
      pasteleria_id: resultado.insertId,
      slug,
    });
  })
);

/** GET /api/vendedor/pasteleria */
router.get(
  '/pasteleria',
  cargarMiPasteleria,
  asyncHandler(async (req, res) => {
    const horarios = await query(
      'SELECT dia_semana, abre, cierra, cerrado FROM horarios_pasteleria WHERE pasteleria_id = ? ORDER BY dia_semana',
      [req.pasteleria.id]
    );
    return res.json({
      pasteleria: {
        ...req.pasteleria,
        lat: req.pasteleria.lat === null ? null : Number(req.pasteleria.lat),
        lng: req.pasteleria.lng === null ? null : Number(req.pasteleria.lng),
        envio_base: Number(req.pasteleria.envio_base),
        calificacion_promedio: Number(req.pasteleria.calificacion_promedio),
        acepta_encargos: Number(req.pasteleria.acepta_encargos) === 1,
      },
      horarios: horarios.map((h) => ({ ...h, abre: horaCorta(h.abre), cierra: horaCorta(h.cierra) })),
    });
  })
);

/** PUT /api/vendedor/pasteleria */
router.put(
  '/pasteleria',
  cargarMiPasteleria,
  [
    body('nombre').optional().trim().isLength({ min: 3, max: 160 }),
    body('tipo').optional().isIn(['comercial', 'independiente']),
    body('lat').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
    body('lng').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  ],
  validar,
  asyncHandler(async (req, res) => {
    if (Object.prototype.hasOwnProperty.call(req.body, 'lat') && Object.prototype.hasOwnProperty.call(req.body, 'lng')) {
      const latitud = toFloat(req.body.lat);
      const longitud = toFloat(req.body.lng);
      if ((latitud === null) !== (longitud === null)) {
        throw crearError(400, 'Indique latitud y longitud juntas, o deje ambas vacias.', 'UBICACION_INCOMPLETA');
      }
    }

    const {
      nombre,
      descripcion,
      tipo,
      telefono,
      whatsapp,
      email,
      sitio_web,
      calle,
      numero,
      colonia,
      municipio,
      estado_geo,
      codigo_postal,
      lat,
      lng,
      logo_url,
      portada_url,
      tiempo_preparacion_min,
      envio_base,
      acepta_encargos,
    } = req.body;

    await execute(
      `UPDATE pastelerias SET
         nombre = COALESCE(?, nombre),
         descripcion = COALESCE(?, descripcion),
         tipo = COALESCE(?, tipo),
         telefono = COALESCE(?, telefono),
         whatsapp = COALESCE(?, whatsapp),
         email = COALESCE(?, email),
         sitio_web = COALESCE(?, sitio_web),
         calle = COALESCE(?, calle),
         numero = COALESCE(?, numero),
         colonia = COALESCE(?, colonia),
         municipio = COALESCE(?, municipio),
         estado_geo = COALESCE(?, estado_geo),
         codigo_postal = COALESCE(?, codigo_postal),
         lat = IF(?, ?, lat),
         lng = IF(?, ?, lng),
         logo_url = COALESCE(?, logo_url),
         portada_url = COALESCE(?, portada_url),
         tiempo_preparacion_min = COALESCE(?, tiempo_preparacion_min),
         envio_base = COALESCE(?, envio_base),
         acepta_encargos = COALESCE(?, acepta_encargos)
       WHERE id = ?`,
      [
        textoONull(nombre),
        textoONull(descripcion),
        textoONull(tipo),
        textoONull(telefono),
        textoONull(whatsapp),
        textoONull(email),
        textoONull(sitio_web),
        textoONull(calle),
        textoONull(numero),
        textoONull(colonia),
        textoONull(municipio),
        textoONull(estado_geo),
        textoONull(codigo_postal),
        Object.prototype.hasOwnProperty.call(req.body, 'lat') && Object.prototype.hasOwnProperty.call(req.body, 'lng') ? 1 : 0,
        toFloat(lat),
        Object.prototype.hasOwnProperty.call(req.body, 'lat') && Object.prototype.hasOwnProperty.call(req.body, 'lng') ? 1 : 0,
        toFloat(lng),
        textoONull(logo_url),
        textoONull(portada_url),
        toInt(tiempo_preparacion_min),
        toFloat(envio_base),
        acepta_encargos === undefined ? null : acepta_encargos ? 1 : 0,
        req.pasteleria.id,
      ]
    );

    return res.json({ mensaje: 'Informacion actualizada. La direccion de entrega se recalcula al guardar.' });
  })
);

/** PUT /api/vendedor/horarios */
router.put(
  '/horarios',
  cargarPedidoHorarios,
  asyncHandler(async (req, res) => {
    const horarios = Array.isArray(req.body?.horarios) ? req.body.horarios : [];
    if (horarios.length === 0) {
      throw crearError(400, 'Envie la lista de horarios de la semana.', 'HORARIOS_VACIOS');
    }

    for (const horario of horarios) {
      const dia = toInt(horario.dia_semana);
      if (dia === null || dia < 0 || dia > 6) continue;
      await execute(
        `INSERT INTO horarios_pasteleria (pasteleria_id, dia_semana, abre, cierra, cerrado)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE abre = VALUES(abre), cierra = VALUES(cierra), cerrado = VALUES(cerrado)`,
        [
          req.pasteleria.id,
          dia,
          horario.cerrado ? null : textoONull(horario.abre),
          horario.cerrado ? null : textoONull(horario.cierra),
          horario.cerrado ? 1 : 0,
        ]
      );
    }

    return res.json({ mensaje: 'Horarios actualizados.' });
  })
);

// Middleware local: valida que exista la pasteleria antes de modificar horarios
async function cargarPedidoHorarios(req, res, next) {
  return cargarMiPasteleria(req, res, next);
}

/* ------------------------------------------------------------------ */
/* Productos, ingredientes y alergenos                                 */
/* ------------------------------------------------------------------ */

/** POST /api/vendedor/imagen (sube una foto a /uploads) */
router.post('/imagen', cargarMiPasteleria, subirImagen, asyncHandler(async (req, res) => {
  if (!req.file) throw crearError(400, 'Seleccione una imagen.', 'IMAGEN_REQUERIDA');
  return res.status(201).json({ url: urlDeArchivo(req.file) });
}));

const SELECT_PRODUCTO_VENDEDOR = `
  SELECT pr.*, c.nombre AS categoria, i.existencias, i.minimo_alerta
    FROM productos pr
    LEFT JOIN categorias c ON c.id = pr.categoria_id
    JOIN inventario i ON i.producto_id = pr.id
`;

/** GET /api/vendedor/productos */
router.get(
  '/productos',
  cargarMiPasteleria,
  asyncHandler(async (req, res) => {
    const filas = await query(
      `${SELECT_PRODUCTO_VENDEDOR} WHERE pr.pasteleria_id = ? ORDER BY pr.nombre ASC`,
      [req.pasteleria.id]
    );
    const ingredientes = await query(
      `SELECT pi.producto_id, i.id, i.nombre FROM producto_ingredientes pi
         JOIN ingredientes i ON i.id = pi.ingrediente_id
        WHERE pi.producto_id IN (SELECT id FROM productos WHERE pasteleria_id = ?)`,
      [req.pasteleria.id]
    );
    const alergenos = await query(
      `SELECT pa2.producto_id, a.id, a.nombre FROM producto_alergenos pa2
         JOIN alergenos a ON a.id = pa2.alergeno_id
        WHERE pa2.producto_id IN (SELECT id FROM productos WHERE pasteleria_id = ?)`,
      [req.pasteleria.id]
    );

    const productos = filas.map((fila) => ({
      ...fila,
      precio: Number(fila.precio),
      precio_oferta: fila.precio_oferta === null ? null : Number(fila.precio_oferta),
      es_destacado: Number(fila.es_destacado) === 1,
      disponible_hoy: Number(fila.disponible_hoy) === 1,
      disponibilidad: calcularDisponibilidad(fila.estado, fila.existencias, fila.minimo_alerta),
      ingredientes: ingredientes.filter((x) => x.producto_id === fila.id).map((x) => ({ id: x.id, nombre: x.nombre })),
      alergenos: alergenos.filter((x) => x.producto_id === fila.id).map((x) => ({ id: x.id, nombre: x.nombre })),
    }));

    return res.json({ productos });
  })
);

/** GET /api/vendedor/productos/:id */
router.get(
  '/productos/:id',
  cargarMiPasteleria,
  asyncHandler(async (req, res) => {
    const producto = await queryOne(
      `${SELECT_PRODUCTO_VENDEDOR} WHERE pr.id = ? AND pr.pasteleria_id = ? LIMIT 1`,
      [Number(req.params.id), req.pasteleria.id]
    );
    if (!producto) throw crearError(404, 'El producto no existe o no le pertenece.');
    const ingredientes = await query(
      `SELECT i.id, i.nombre FROM producto_ingredientes pi
         JOIN ingredientes i ON i.id = pi.ingrediente_id
        WHERE pi.producto_id = ?`,
      [producto.id]
    );
    const alergenos = await query(
      `SELECT a.id, a.nombre FROM producto_alergenos pa
         JOIN alergenos a ON a.id = pa.alergeno_id
        WHERE pa.producto_id = ?`,
      [producto.id]
    );
    return res.json({
      producto: {
        ...producto,
        precio: Number(producto.precio),
        precio_oferta: producto.precio_oferta === null ? null : Number(producto.precio_oferta),
        ingredientes,
        alergenos,
      },
    });
  })
);

const REGLAS_PRODUCTO = [
  body('nombre').trim().isLength({ min: 2, max: 160 }).withMessage('Escriba el nombre del producto.'),
  body('precio').isFloat({ min: 0 }).withMessage('Indique un precio valido.'),
  body('precio_oferta').optional({ nullable: true }).isFloat({ min: 0 }),
  body('estado').optional().isIn(['borrador', 'publicado', 'pausado']),
  body('existencias').optional().isInt({ min: 0 }),
  body('minimo_alerta').optional().isInt({ min: 0 }),
  body('categoria_id').optional({ nullable: true }).isInt({ min: 1 }),
  body('ingredientes').optional().isArray(),
  body('alergenos').optional().isArray(),
];

/** POST /api/vendedor/productos */
router.post(
  '/productos',
  cargarMiPasteleria,
  REGLAS_PRODUCTO,
  validar,
  asyncHandler(async (req, res) => {
    const {
      nombre,
      descripcion,
      precio,
      precio_oferta,
      tamano,
      porciones,
      categoria_id,
      imagen_url,
      estado = 'borrador',
      es_destacado,
      disponible_hoy,
      tiempo_preparacion_min,
      existencias = 0,
      minimo_alerta = 3,
      ingredientes = [],
      alergenos = [],
    } = req.body;

    const slug = await slugProductoUnico(req.pasteleria.id, nombre);

    const productoId = await withTransaction(async (connection) => {
      const [resultado] = await connection.execute(
        `INSERT INTO productos
           (pasteleria_id, categoria_id, nombre, slug, descripcion, precio, precio_oferta, tamano,
            porciones, imagen_url, estado, es_destacado, disponible_hoy, tiempo_preparacion_min)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.pasteleria.id,
          toInt(categoria_id) ?? null,
          nombre,
          slug,
          textoONull(descripcion),
          toFloat(precio),
          toFloat(precio_oferta),
          textoONull(tamano),
          textoONull(porciones),
          textoONull(imagen_url),
          estado,
          es_destacado ? 1 : 0,
          disponible_hoy === undefined ? 1 : disponible_hoy ? 1 : 0,
          toInt(tiempo_preparacion_min),
        ]
      );
      await connection.execute(
        'INSERT INTO inventario (producto_id, existencias, minimo_alerta) VALUES (?, ?, ?)',
        [resultado.insertId, toInt(existencias, 0), toInt(minimo_alerta, 3)]
      );
      return resultado.insertId;
    });

    await guardarIngredientesYAlergenos(productoId, ingredientes, alergenos);

    return res.status(201).json({ mensaje: 'Producto creado.', producto_id: productoId, slug });
  })
);

/** PUT /api/vendedor/productos/:id */
router.put(
  '/productos/:id',
  cargarMiPasteleria,
  [
    param('id').isInt({ min: 1 }),
    body('nombre').optional().trim().isLength({ min: 2, max: 160 }),
    body('precio').optional().isFloat({ min: 0 }),
    body('estado').optional().isIn(['borrador', 'publicado', 'pausado']),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const producto = await queryOne('SELECT * FROM productos WHERE id = ? AND pasteleria_id = ? LIMIT 1', [
      Number(req.params.id),
      req.pasteleria.id,
    ]);
    if (!producto) throw crearError(404, 'El producto no existe o no le pertenece.');

    const {
      nombre,
      descripcion,
      precio,
      precio_oferta,
      tamano,
      porciones,
      categoria_id,
      imagen_url,
      estado,
      es_destacado,
      disponible_hoy,
      tiempo_preparacion_min,
      ingredientes,
      alergenos,
    } = req.body;

    let slug = producto.slug;
    if (textoONull(nombre) && nombre !== producto.nombre) {
      slug = await slugProductoUnico(req.pasteleria.id, nombre, producto.id);
    }

    await execute(
      `UPDATE productos SET
         nombre = COALESCE(?, nombre),
         slug = ?,
         descripcion = COALESCE(?, descripcion),
         precio = COALESCE(?, precio),
         precio_oferta = ?,
         tamano = COALESCE(?, tamano),
         porciones = COALESCE(?, porciones),
         categoria_id = COALESCE(?, categoria_id),
         imagen_url = COALESCE(?, imagen_url),
         estado = COALESCE(?, estado),
         es_destacado = COALESCE(?, es_destacado),
         disponible_hoy = COALESCE(?, disponible_hoy),
         tiempo_preparacion_min = COALESCE(?, tiempo_preparacion_min)
       WHERE id = ? AND pasteleria_id = ?`,
      [
        textoONull(nombre),
        slug,
        textoONull(descripcion),
        toFloat(precio),
        precio_oferta === undefined ? producto.precio_oferta : toFloat(precio_oferta),
        textoONull(tamano),
        textoONull(porciones),
        toInt(categoria_id),
        textoONull(imagen_url),
        textoONull(estado),
        es_destacado === undefined ? null : es_destacado ? 1 : 0,
        disponible_hoy === undefined ? null : disponible_hoy ? 1 : 0,
        toInt(tiempo_preparacion_min),
        producto.id,
        req.pasteleria.id,
      ]
    );

    if (Array.isArray(ingredientes) || Array.isArray(alergenos)) {
      await guardarIngredientesYAlergenos(producto.id, ingredientes ?? [], alergenos ?? []);
    }

    return res.json({ mensaje: 'Producto actualizado.' });
  })
);

/** DELETE /api/vendedor/productos/:id */
router.delete(
  '/productos/:id',
  cargarMiPasteleria,
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const producto = await queryOne('SELECT id FROM productos WHERE id = ? AND pasteleria_id = ? LIMIT 1', [
      Number(req.params.id),
      req.pasteleria.id,
    ]);
    if (!producto) throw crearError(404, 'El producto no existe o no le pertenece.');

    await execute('DELETE FROM productos WHERE id = ?', [producto.id]);
    return res.json({ mensaje: 'Producto eliminado.' });
  })
);

/**
 * PUT /api/vendedor/productos/:id/inventario
 * Actualiza existencias. Enviar 0 marca el producto como agotado;
 * reponer existencias lo reactiva si estaba agotado.
 */
router.put(
  '/productos/:id/inventario',
  cargarMiPasteleria,
  [
    param('id').isInt({ min: 1 }),
    body('existencias').isInt({ min: 0 }).withMessage('Las existencias deben ser un entero mayor o igual a cero.'),
    body('minimo_alerta').optional().isInt({ min: 0 }),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const producto = await queryOne('SELECT * FROM productos WHERE id = ? AND pasteleria_id = ? LIMIT 1', [
      Number(req.params.id),
      req.pasteleria.id,
    ]);
    if (!producto) throw crearError(404, 'El producto no existe o no le pertenece.');

    const existencias = toInt(req.body.existencias, 0);
    const minimo = toInt(req.body.minimo_alerta);

    await withTransaction(async (connection) => {
      await connection.execute(
        `INSERT INTO inventario (producto_id, existencias, minimo_alerta)
         VALUES (?, ?, COALESCE(?, 3))
         ON DUPLICATE KEY UPDATE existencias = VALUES(existencias),
                                 minimo_alerta = COALESCE(VALUES(minimo_alerta), minimo_alerta)`,
        [producto.id, existencias, minimo]
      );
      if (existencias > 0 && producto.estado === 'pausado') {
        return; // se mantiene pausado hasta que el vendedor decida publicarlo
      }
    });

    const actualizado = await queryOne(
      'SELECT pr.estado, i.existencias, i.minimo_alerta FROM productos pr JOIN inventario i ON i.producto_id = pr.id WHERE pr.id = ?',
      [producto.id]
    );

    return res.json({
      mensaje: 'Inventario actualizado.',
      inventario: {
        existencias: Number(actualizado.existencias),
        minimo_alerta: Number(actualizado.minimo_alerta),
        disponibilidad: calcularDisponibilidad(
          actualizado.estado,
          actualizado.existencias,
          actualizado.minimo_alerta
        ),
      },
    });
  })
);

/* ------------------------------------------------------------------ */
/* Pedidos                                                             */
/* ------------------------------------------------------------------ */

/** GET /api/vendedor/pedidos?estado= */
router.get(
  '/pedidos',
  cargarMiPasteleria,
  asyncHandler(async (req, res) => {
    const parametros = [req.pasteleria.id];
    let filtro = '';
    if (textoONull(req.query.estado)) {
      filtro = 'AND p.estado = ?';
      parametros.push(req.query.estado);
    }

    const pedidos = await query(
      `SELECT p.id, p.folio, p.estado, p.tipo_entrega, p.subtotal, p.costo_envio, p.total,
              p.fecha_entrega, p.metodo_pago, p.nota_cliente, p.creado_en,
              u.id AS cliente_id, u.nombre AS cliente, u.email AS cliente_email, u.telefono AS cliente_telefono,
              (SELECT COUNT(*) FROM pedido_detalles d WHERE d.pedido_id = p.id) AS productos
         FROM pedidos p
         JOIN usuarios u ON u.id = p.cliente_id
        WHERE p.pasteleria_id = ? ${filtro}
        ORDER BY p.creado_en DESC`,
      parametros
    );

    return res.json({
      pedidos: pedidos.map((p) => ({ ...p, etiqueta_estado: etiquetaEstado(p.estado) })),
    });
  })
);

/** PUT /api/vendedor/pedidos/:id/estado */
router.put(
  '/pedidos/:id/estado',
  cargarMiPasteleria,
  [
    param('id').isInt({ min: 1 }),
    body('estado')
      .isIn(['pendiente', 'confirmado', 'en_preparacion', 'listo', 'entregado', 'cancelado'])
      .withMessage('Estado no valido.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const pedido = await queryOne('SELECT * FROM pedidos WHERE id = ? AND pasteleria_id = ? LIMIT 1', [
      Number(req.params.id),
      req.pasteleria.id,
    ]);
    if (!pedido) throw crearError(404, 'El pedido no existe o no le pertenece.');

    await cambiarEstadoPedido(pedido, req.body.estado, textoONull(req.body.nota_vendedor));
    return res.json({ mensaje: 'Estado del pedido actualizado.', pedido: await obtenerPedidoCompleto(pedido.id) });
  })
);

/** GET /api/vendedor/clientes */
router.get(
  '/clientes',
  cargarMiPasteleria,
  asyncHandler(async (req, res) => {
    const clientes = await query(
      `SELECT u.id, u.nombre, u.email, u.telefono,
              COUNT(p.id) AS pedidos,
              COALESCE(SUM(p.total), 0) AS total_comprado,
              MAX(p.creado_en) AS ultimo_pedido
         FROM pedidos p
         JOIN usuarios u ON u.id = p.cliente_id
        WHERE p.pasteleria_id = ?
        GROUP BY u.id, u.nombre, u.email, u.telefono
        ORDER BY total_comprado DESC`,
      [req.pasteleria.id]
    );
    return res.json({ clientes });
  })
);

/* ------------------------------------------------------------------ */
/* Agenda de encargos                                                  */
/* ------------------------------------------------------------------ */

/** GET /api/vendedor/encargos?estado=&desde=&hasta= */
router.get(
  '/encargos',
  cargarMiPasteleria,
  asyncHandler(async (req, res) => {
    const condiciones = ['e.pasteleria_id = ?'];
    const parametros = [req.pasteleria.id];

    if (textoONull(req.query.estado)) {
      condiciones.push('e.estado = ?');
      parametros.push(req.query.estado);
    }
    if (textoONull(req.query.desde)) {
      condiciones.push('e.fecha_entrega >= ?');
      parametros.push(req.query.desde);
    }
    if (textoONull(req.query.hasta)) {
      condiciones.push('e.fecha_entrega <= ?');
      parametros.push(req.query.hasta);
    }

    const encargos = await query(
      `SELECT e.*, pr.nombre AS producto
         FROM encargos e
         LEFT JOIN productos pr ON pr.id = e.producto_id
        WHERE ${condiciones.join(' AND ')}
        ORDER BY e.fecha_entrega ASC`,
      parametros
    );

    return res.json({
      encargos: encargos.map((e) => ({
        ...e,
        total: Number(e.total),
        anticipo: Number(e.anticipo),
        saldo: Number(e.saldo),
        etiqueta_estado: etiquetaEstado(e.estado),
      })),
    });
  })
);

/** POST /api/vendedor/encargos (registrar un encargo manualmente) */
router.post(
  '/encargos',
  cargarMiPasteleria,
  [
    body('titulo').trim().isLength({ min: 3, max: 160 }).withMessage('Escriba el titulo del encargo.'),
    body('fecha_entrega').isISO8601().withMessage('Indique una fecha de entrega valida.'),
    body('cliente_nombre').trim().isLength({ min: 3, max: 120 }).withMessage('Escriba el nombre del cliente.'),
    body('cliente_email').trim().isEmail().withMessage('Escriba un correo valido del cliente.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const {
      titulo,
      descripcion_diseno,
      sabor,
      tipo_pastel,
      tamano,
      relleno,
      texto_pastel,
      referencias_url,
      porciones,
      fecha_entrega,
      producto_id,
      cliente_nombre,
      cliente_email,
      cliente_telefono,
      observaciones,
      total = 0,
      anticipo = 0,
    } = req.body;

    const fechaEntrega = new Date(fecha_entrega);
    if (Number.isNaN(fechaEntrega.getTime())) {
      throw crearError(400, 'La fecha de entrega no es valida.', 'FECHA_INVALIDA');
    }

    const totalNumero = Math.max(0, toFloat(total, 0));
    const anticipoNumero = Math.min(Math.max(0, toFloat(anticipo, 0)), totalNumero);

    // Si el correo corresponde a un usuario registrado, se vincula la cuenta.
    const cliente = await queryOne('SELECT id FROM usuarios WHERE email = ? LIMIT 1', [cliente_email]);
    const folio = generateFolio('ENC');

    const resultado = await execute(
      `INSERT INTO encargos
         (folio, cliente_id, pasteleria_id, cliente_nombre, cliente_email, cliente_telefono, producto_id,
          titulo, descripcion_diseno, sabor, tipo_pastel, tamano, relleno, texto_pastel, referencias_url,
          porciones, fecha_entrega, estado, observaciones, total, anticipo, saldo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'recibido', ?, ?, ?, ?)`,
      [
        folio,
        cliente?.id ?? null,
        req.pasteleria.id,
        cliente_nombre,
        cliente_email,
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
        calcularSaldo(totalNumero, anticipoNumero),
      ]
    );

    if (cliente) {
      await notificarEnApp({
        usuarioId: cliente.id,
        tipo: 'encargo_creado',
        titulo: `Encargo ${folio} registrado`,
        mensaje: `${req.pasteleria.nombre} registro tu encargo "${titulo}".`,
        encargoId: resultado.insertId,
      });
      await encolarCorreo({
        usuarioId: cliente.id,
        email: cliente_email,
        tipo: 'encargo_creado',
        plantilla: plantillas.confirmacionEncargo({
          nombre: cliente_nombre,
          folio,
          titulo,
          pasteleria: req.pasteleria.nombre,
          fechaEntrega,
          total: totalNumero,
          anticipo: anticipoNumero,
          saldo: calcularSaldo(totalNumero, anticipoNumero),
        }),
        encargoId: resultado.insertId,
      });
    }

    return res.status(201).json({
      mensaje: 'Encargo registrado en la agenda.',
      encargo: await obtenerEncargoCompleto(resultado.insertId),
    });
  })
);

/** PUT /api/vendedor/encargos/:id */
router.put(
  '/encargos/:id',
  cargarMiPasteleria,
  [
    param('id').isInt({ min: 1 }),
    body('estado')
      .optional()
      .isIn(['recibido', 'confirmado', 'en_preparacion', 'listo', 'entregado', 'cancelado'])
      .withMessage('Estado no valido.'),
    body('fecha_entrega').optional().isISO8601(),
    body('total').optional().isFloat({ min: 0 }),
    body('anticipo').optional().isFloat({ min: 0 }),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const encargo = await queryOne('SELECT * FROM encargos WHERE id = ? AND pasteleria_id = ? LIMIT 1', [
      Number(req.params.id),
      req.pasteleria.id,
    ]);
    if (!encargo) throw crearError(404, 'El encargo no existe o no le pertenece.');

    const {
      estado,
      observaciones,
      total,
      anticipo,
      fecha_entrega,
      descripcion_diseno,
      tipo_pastel,
      tamano,
      sabor,
      relleno,
      texto_pastel,
      referencias_url,
    } = req.body;

    const totalFinal = total === undefined ? Number(encargo.total) : Math.max(0, toFloat(total, 0));
    const anticipoFinal =
      anticipo === undefined
        ? Number(encargo.anticipo)
        : Math.min(Math.max(0, toFloat(anticipo, 0)), totalFinal);

    await execute(
      `UPDATE encargos SET
         estado = COALESCE(?, estado),
         observaciones = COALESCE(?, observaciones),
         descripcion_diseno = COALESCE(?, descripcion_diseno),
         tipo_pastel = COALESCE(?, tipo_pastel),
         tamano = COALESCE(?, tamano),
         sabor = COALESCE(?, sabor),
         relleno = COALESCE(?, relleno),
         texto_pastel = COALESCE(?, texto_pastel),
         referencias_url = COALESCE(?, referencias_url),
         total = ?,
         anticipo = ?,
         saldo = ?,
         fecha_entrega = COALESCE(?, fecha_entrega),
         recordatorio_enviado = recordatorio_enviado
       WHERE id = ? AND pasteleria_id = ?`,
      [
        textoONull(estado),
        textoONull(observaciones),
        textoONull(descripcion_diseno),
        textoONull(tipo_pastel),
        textoONull(tamano),
        textoONull(sabor),
        textoONull(relleno),
        textoONull(texto_pastel),
        textoONull(referencias_url),
        totalFinal,
        anticipoFinal,
        calcularSaldo(totalFinal, anticipoFinal),
        textoONull(fecha_entrega),
        encargo.id,
        req.pasteleria.id,
      ]
    );

    if (textoONull(estado) && estado !== encargo.estado) {
      const etiqueta = etiquetaEstado(estado);
      if (encargo.cliente_id) {
        await notificarEnApp({
          usuarioId: encargo.cliente_id,
          tipo: 'encargo_estado',
          titulo: `Encargo ${encargo.folio}: ${etiqueta}`,
          mensaje: `Tu encargo "${encargo.titulo}" ahora esta ${etiqueta}.`,
          encargoId: encargo.id,
        });
      }
      await encolarCorreo({
        usuarioId: encargo.cliente_id ?? req.user.id,
        email: encargo.cliente_email,
        tipo: 'encargo_estado',
        plantilla: plantillas.cambioEstadoEncargo({
          nombre: encargo.cliente_nombre,
          folio: encargo.folio,
          titulo: encargo.titulo,
          estado: etiqueta,
        }),
        encargoId: encargo.id,
      });
    }

    return res.json({ mensaje: 'Encargo actualizado.', encargo: await obtenerEncargoCompleto(encargo.id) });
  })
);

/* ------------------------------------------------------------------ */
/* Resenas                                                             */
/* ------------------------------------------------------------------ */

/** GET /api/vendedor/resenas */
router.get(
  '/resenas',
  cargarMiPasteleria,
  asyncHandler(async (req, res) => {
    const recibidas = await query(
      `SELECT r.id, r.calificacion, r.comentario, r.estado, r.verificada, r.respuesta_vendedor,
              r.creado_en, u.nombre AS autor, r.pedido_id
         FROM resenas r JOIN usuarios u ON u.id = r.autor_id
        WHERE r.pasteleria_id = ? AND r.tipo = 'cliente_a_pasteleria'
        ORDER BY r.creado_en DESC`,
      [req.pasteleria.id]
    );

    const enviadas = await query(
      `SELECT r.id, r.calificacion, r.comentario, r.estado, r.creado_en,
              u.nombre AS destinatario, r.pedido_id
         FROM resenas r JOIN usuarios u ON u.id = r.destinatario_id
        WHERE r.autor_id = ? AND r.tipo = 'vendedor_a_cliente'
        ORDER BY r.creado_en DESC`,
      [req.user.id]
    );

    const pedidosPorCalificar = await query(
      `SELECT p.id, p.folio, p.total, p.fecha_entrega, u.nombre AS cliente
         FROM pedidos p JOIN usuarios u ON u.id = p.cliente_id
        WHERE p.pasteleria_id = ? AND p.estado = 'entregado'
          AND NOT EXISTS (SELECT 1 FROM resenas r WHERE r.pedido_id = p.id AND r.autor_id = ?)
        ORDER BY p.fecha_entrega DESC`,
      [req.pasteleria.id, req.user.id]
    );

    return res.json({ recibidas, enviadas, pedidos_por_calificar: pedidosPorCalificar });
  })
);

/** POST /api/vendedor/resenas (calificar a un comprador) */
router.post(
  '/resenas',
  cargarMiPasteleria,
  [
    body('pedido_id').isInt({ min: 1 }),
    body('calificacion').isInt({ min: 1, max: 5 }),
    body('comentario').optional({ nullable: true }).trim().isLength({ max: 600 }),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const pedido = await queryOne('SELECT * FROM pedidos WHERE id = ? AND pasteleria_id = ? LIMIT 1', [
      Number(req.body.pedido_id),
      req.pasteleria.id,
    ]);
    if (!pedido) throw crearError(404, 'El pedido indicado no pertenece a su pasteleria.');
    if (pedido.estado !== 'entregado') {
      throw crearError(409, 'Solo puede calificar pedidos entregados.', 'PEDIDO_NO_ENTREGADO');
    }

    const existente = await queryOne('SELECT id FROM resenas WHERE pedido_id = ? AND autor_id = ? LIMIT 1', [
      pedido.id,
      req.user.id,
    ]);
    if (existente) throw crearError(409, 'Ya califico este pedido.');

    const resultado = await execute(
      `INSERT INTO resenas
         (pasteleria_id, autor_id, destinatario_id, pedido_id, tipo, calificacion, comentario, estado, verificada)
       VALUES (?, ?, ?, ?, 'vendedor_a_cliente', ?, ?, 'pendiente', 1)`,
      [
        req.pasteleria.id,
        req.user.id,
        pedido.cliente_id,
        pedido.id,
        req.body.calificacion,
        textoONull(req.body.comentario),
      ]
    );

    return res.status(201).json({ mensaje: 'Calificacion registrada.', resena_id: resultado.insertId });
  })
);

/** POST /api/vendedor/resenas/:id/responder */
router.post(
  '/resenas/:id/responder',
  cargarMiPasteleria,
  [
    param('id').isInt({ min: 1 }),
    body('respuesta').trim().isLength({ min: 3, max: 600 }).withMessage('Escriba una respuesta breve.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const resena = await queryOne('SELECT * FROM resenas WHERE id = ? AND pasteleria_id = ? LIMIT 1', [
      Number(req.params.id),
      req.pasteleria.id,
    ]);
    if (!resena) throw crearError(404, 'La resena no existe o no pertenece a su pasteleria.');

    await execute('UPDATE resenas SET respuesta_vendedor = ? WHERE id = ?', [req.body.respuesta, resena.id]);
    await recalcularCalificacion(req.pasteleria.id);

    return res.json({ mensaje: 'Respuesta publicada.' });
  })
);

export default router;
