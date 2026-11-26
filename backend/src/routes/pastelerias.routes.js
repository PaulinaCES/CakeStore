import { Router } from 'express';
import { query as qv } from 'express-validator';
import { query, queryOne } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { optionalAuth } from '../middleware/auth.js';
import { validar } from '../middleware/validate.js';
import { pasteleriaPublica, horarioPublico, productoPublico } from '../utils/serializers.js';
import {
  haversineKm,
  ordenamientoSeguro,
  paginacion,
  patronLike,
  textoONull,
  toFloat,
  toInt,
  estaAbierto,
} from '../utils/helpers.js';

const router = Router();

const COLUMNAS = `
  pa.id, pa.nombre, pa.slug, pa.descripcion, pa.tipo, pa.telefono, pa.whatsapp, pa.email, pa.sitio_web,
  pa.calle, pa.numero, pa.colonia, pa.municipio, pa.estado_geo, pa.codigo_postal, pa.pais,
  pa.lat, pa.lng, pa.logo_url, pa.portada_url, pa.calificacion_promedio, pa.total_resenas,
  pa.tiempo_preparacion_min, pa.envio_base, pa.acepta_encargos, pa.estado AS estado_publicacion,
  pa.creado_en,
  (SELECT MIN(COALESCE(pr.precio_oferta, pr.precio))
     FROM productos pr JOIN inventario i ON i.producto_id = pr.id
    WHERE pr.pasteleria_id = pa.id AND pr.estado = 'publicado' AND i.existencias > 0) AS precio_minimo,
  (SELECT MAX(COALESCE(pr.precio_oferta, pr.precio))
     FROM productos pr JOIN inventario i ON i.producto_id = pr.id
    WHERE pr.pasteleria_id = pa.id AND pr.estado = 'publicado' AND i.existencias > 0) AS precio_maximo,
  (SELECT COUNT(*)
     FROM productos pr JOIN inventario i ON i.producto_id = pr.id
    WHERE pr.pasteleria_id = pa.id AND pr.estado = 'publicado' AND i.existencias > 0) AS productos_disponibles
`;

const ORDENES = {
  relevancia: 'pa.calificacion_promedio DESC, pa.total_resenas DESC, pa.nombre ASC',
  calificacion: 'pa.calificacion_promedio DESC, pa.total_resenas DESC',
  nombre: 'pa.nombre ASC',
  precio_asc: 'precio_minimo ASC',
  precio_desc: 'precio_minimo DESC',
  recientes: 'pa.creado_en DESC',
};

function construirCondiciones(filtros) {
  const condiciones = ["pa.estado = 'aprobada'", "pa.nombre NOT LIKE '[DEMO]%'"];
  const parametros = [];

  const busqueda = textoONull(filtros.busqueda);
  if (busqueda) {
    const patron = patronLike(busqueda);
    condiciones.push(`(
      pa.nombre LIKE ? OR pa.descripcion LIKE ? OR pa.colonia LIKE ? OR
      pa.municipio LIKE ? OR pa.estado_geo LIKE ? OR pa.codigo_postal LIKE ? OR
      EXISTS (SELECT 1 FROM productos x LEFT JOIN categorias cc ON cc.id = x.categoria_id
               WHERE x.pasteleria_id = pa.id AND x.estado = 'publicado'
                 AND (x.nombre LIKE ? OR cc.nombre LIKE ?))
    )`);
    parametros.push(patron, patron, patron, patron, patron, patron, patron, patron);
  }

  const categoria = textoONull(filtros.categoria);
  if (categoria) {
    condiciones.push(`EXISTS (
      SELECT 1 FROM productos x
        JOIN categorias c ON c.id = x.categoria_id
        JOIN inventario ix ON ix.producto_id = x.id
       WHERE x.pasteleria_id = pa.id AND x.estado = 'publicado' AND ix.existencias > 0 AND c.slug = ?
    )`);
    parametros.push(categoria);
  }

  const municipio = textoONull(filtros.municipio ?? filtros.localidad);
  if (municipio) {
    const patron = patronLike(municipio);
    condiciones.push('(pa.municipio LIKE ? OR pa.estado_geo LIKE ? OR pa.colonia LIKE ?)');
    parametros.push(patron, patron, patron);
  }

  const tipo = textoONull(filtros.tipo);
  if (tipo === 'comercial' || tipo === 'independiente') {
    condiciones.push('pa.tipo = ?');
    parametros.push(tipo);
  }

  const calificacionMin = toFloat(filtros.calificacion_min);
  if (calificacionMin !== null) {
    condiciones.push('pa.calificacion_promedio >= ?');
    parametros.push(calificacionMin);
  }

  const precioMax = toFloat(filtros.precio_max);
  if (precioMax !== null) {
    condiciones.push(`EXISTS (
      SELECT 1 FROM productos x JOIN inventario ix ON ix.producto_id = x.id
       WHERE x.pasteleria_id = pa.id AND x.estado = 'publicado' AND ix.existencias > 0
         AND COALESCE(x.precio_oferta, x.precio) <= ?
    )`);
    parametros.push(precioMax);
  }

  if (String(filtros.solo_con_productos) === 'true') {
    condiciones.push(`EXISTS (
      SELECT 1 FROM productos x JOIN inventario ix ON ix.producto_id = x.id
       WHERE x.pasteleria_id = pa.id AND x.estado = 'publicado' AND ix.existencias > 0
    )`);
  }

  if (String(filtros.acepta_encargos) === 'true') {
    condiciones.push('pa.acepta_encargos = 1');
  }

  return { where: condiciones.join(' AND '), parametros };
}

/** Devuelve { datos, total, pagina, limite, totalPaginas }. */
async function listarPastelerias(filtros) {
  const { where, parametros } = construirCondiciones(filtros);
  const { pagina, limite, offset } = paginacion(filtros, 12, 48);
  const lat = toFloat(filtros.lat);
  const lng = toFloat(filtros.lng);
  const radioKm = toFloat(filtros.radio_km);
  const localidadCercana = textoONull(filtros.localidad_cercana);
  const usarCercania = lat !== null && lng !== null &&
    (radioKm !== null || String(filtros.orden) === 'cercania');
  const parametrosWhere = [...parametros];
  const expresionDistancia =
    '(6371 * ACOS(LEAST(1, GREATEST(-1, COS(RADIANS(?)) * COS(RADIANS(pa.lat)) * COS(RADIANS(pa.lng) - RADIANS(?)) + SIN(RADIANS(?)) * SIN(RADIANS(pa.lat))))))';
  let whereFinal = where;
  let orden = ordenamientoSeguro(ORDENES, filtros.orden, 'relevancia');
  const parametrosOrden = [];

  if (usarCercania) {
    if (radioKm !== null) {
      const radioCondition = `pa.lat IS NOT NULL AND pa.lng IS NOT NULL AND ${expresionDistancia} <= ?`;
      parametrosWhere.push(lat, lng, lat, radioKm);
      if (localidadCercana) {
        whereFinal += ` AND (${radioCondition} OR ((pa.lat IS NULL OR pa.lng IS NULL) AND (pa.municipio LIKE ? OR pa.colonia LIKE ? OR pa.estado_geo LIKE ?)))`;
        const patronLocalidad = patronLike(localidadCercana);
        parametrosWhere.push(patronLocalidad, patronLocalidad, patronLocalidad);
      } else {
        whereFinal += ` AND (${radioCondition})`;
      }
    } else {
      whereFinal += ' AND pa.lat IS NOT NULL AND pa.lng IS NOT NULL';
    }
    orden = `(pa.lat IS NULL OR pa.lng IS NULL) ASC, ${expresionDistancia} ASC, pa.nombre ASC`;
    parametrosOrden.push(lat, lng, lat);
  }

  const filas = await query(
    `SELECT ${COLUMNAS} FROM pastelerias pa WHERE ${whereFinal} ORDER BY ${orden} LIMIT ${limite} OFFSET ${offset}`,
    [...parametrosWhere, ...parametrosOrden]
  );

  let datos = filas.map((fila) => {
    const distancia =
      lat !== null && lng !== null && fila.lat !== null && fila.lng !== null
        ? haversineKm(lat, lng, fila.lat, fila.lng)
        : null;
    return pasteleriaPublica(fila, {
      distancia_km: distancia,
      precio_minimo: fila.precio_minimo === null ? null : Number(fila.precio_minimo),
      precio_maximo: fila.precio_maximo === null ? null : Number(fila.precio_maximo),
      productos_disponibles: Number(fila.productos_disponibles ?? 0),
    });
  });

  const { total } = await queryOne(
    `SELECT COUNT(*) AS total FROM pastelerias pa WHERE ${whereFinal}`,
    parametrosWhere
  );

  return {
    datos,
    total: Number(total),
    pagina,
    limite,
    totalPaginas: Math.max(1, Math.ceil(Number(total) / limite)),
  };
}

/** GET /api/pastelerias */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const resultado = await listarPastelerias(req.query);
    return res.json({
      pastelerias: resultado.datos,
      paginacion: {
        total: resultado.total,
        pagina: resultado.pagina,
        limite: resultado.limite,
        total_paginas: resultado.totalPaginas,
      },
    });
  })
);

/** GET /api/pastelerias/cercanas?lat=&lng=&radio_km= */
router.get(
  '/cercanas',
  [
    qv('lat').isFloat({ min: -90, max: 90 }).withMessage('Latitud invalida.'),
    qv('lng').isFloat({ min: -180, max: 180 }).withMessage('Longitud invalida.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const resultado = await listarPastelerias({
      ...req.query,
      orden: 'cercania',
      radio_km: req.query.radio_km ?? 15,
    });
    return res.json({
      pastelerias: resultado.datos,
      paginacion: { total: resultado.total, pagina: resultado.pagina, limite: resultado.limite },
      centro: { lat: toFloat(req.query.lat), lng: toFloat(req.query.lng) },
      radio_km: toFloat(req.query.radio_km ?? 15),
    });
  })
);

/** GET /api/pastelerias/destacadas */
router.get(
  '/destacadas',
  asyncHandler(async (_req, res) => {
    const filas = await query(
      `SELECT ${COLUMNAS} FROM pastelerias pa
        WHERE pa.estado = 'aprobada' AND pa.nombre NOT LIKE '[DEMO]%'
          AND EXISTS (SELECT 1 FROM productos x JOIN inventario ix ON ix.producto_id = x.id
                       WHERE x.pasteleria_id = pa.id AND x.estado = 'publicado' AND ix.existencias > 0)
        ORDER BY pa.calificacion_promedio DESC, pa.total_resenas DESC, pa.creado_en DESC
        LIMIT 6`
    );
    return res.json({ pastelerias: filas.map((fila) => pasteleriaPublica(fila)) });
  })
);

/** GET /api/pastelerias/comparar?ids=1,2,3 */
router.get(
  '/comparar',
  asyncHandler(async (req, res) => {
    const ids = String(req.query.ids ?? '')
      .split(',')
      .map((valor) => toInt(valor.trim()))
      .filter((valor) => valor !== null)
      .slice(0, 4);

    if (ids.length === 0) {
      return res.status(400).json({ error: 'Indique al menos un identificador en el parametro ids.' });
    }

    const marcadores = ids.map(() => '?').join(',');
    const filas = await query(
      `SELECT ${COLUMNAS} FROM pastelerias pa
        WHERE pa.estado = 'aprobada' AND pa.nombre NOT LIKE '[DEMO]%' AND pa.id IN (${marcadores})`,
      ids
    );

    const horarios = await query(
      `SELECT pasteleria_id, dia_semana, abre, cierra, cerrado
         FROM horarios_pasteleria WHERE pasteleria_id IN (${marcadores})
        ORDER BY pasteleria_id, dia_semana`,
      ids
    );

    const lat = toFloat(req.query.lat);
    const lng = toFloat(req.query.lng);

    const resultado = filas.map((fila) => {
      const propios = horarios.filter((h) => h.pasteleria_id === fila.id).map(horarioPublico);
      return pasteleriaPublica(fila, {
        horarios: propios,
        abierto_ahora: estaAbierto(propios),
        precio_minimo: fila.precio_minimo === null ? null : Number(fila.precio_minimo),
        precio_maximo: fila.precio_maximo === null ? null : Number(fila.precio_maximo),
        productos_disponibles: Number(fila.productos_disponibles ?? 0),
        distancia_km:
          lat !== null && lng !== null ? haversineKm(lat, lng, fila.lat, fila.lng) : null,
      });
    });

    return res.json({ comparacion: resultado });
  })
);

/** GET /api/pastelerias/:idOrSlug */
router.get(
  '/:idOrSlug',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { idOrSlug } = req.params;
    const esNumerico = /^\d+$/.test(idOrSlug);
    const fila = await queryOne(
      `SELECT ${COLUMNAS} FROM pastelerias pa
        WHERE pa.${esNumerico ? 'id' : 'slug'} = ? AND pa.nombre NOT LIKE '[DEMO]%' LIMIT 1`,
      [esNumerico ? Number(idOrSlug) : idOrSlug]
    );

    if (!fila) {
      return res.status(404).json({ error: 'La pasteleria solicitada no existe.' });
    }

    const esDueno = req.user && req.user.id === fila.usuario_id;
    const esAdmin = req.user && req.user.rol === 'admin';
    if (fila.estado_publicacion !== 'aprobada' && !esDueno && !esAdmin) {
      return res.status(404).json({ error: 'La pasteleria solicitada no esta disponible.' });
    }

    const horarios = (
      await query(
        `SELECT dia_semana, abre, cierra, cerrado FROM horarios_pasteleria
          WHERE pasteleria_id = ? ORDER BY dia_semana`,
        [fila.id]
      )
    ).map(horarioPublico);

    const categorias = await query(
      `SELECT c.id, c.nombre, c.slug,
              COUNT(pr.id) AS productos
         FROM categorias c
         JOIN productos pr ON pr.categoria_id = c.id AND pr.pasteleria_id = ? AND pr.estado = 'publicado'
         JOIN inventario i ON i.producto_id = pr.id AND i.existencias > 0
        GROUP BY c.id, c.nombre, c.slug
        ORDER BY c.orden`,
      [fila.id]
    );

    const productos = (
      await query(
        `SELECT pr.id, pr.nombre, pr.slug, pr.descripcion, pr.precio, pr.precio_oferta, pr.tamano, pr.porciones,
                pr.imagen_url, pr.estado, pr.es_destacado, pr.disponible_hoy, pr.tiempo_preparacion_min,
                pr.categoria_id, c.nombre AS categoria, c.slug AS categoria_slug,
                pa.id AS pasteleria_id, pa.nombre AS pasteleria, pa.slug AS pasteleria_slug,
                pa.tipo AS pasteleria_tipo, pa.municipio, pa.colonia, pa.estado_geo,
                pa.lat AS pasteleria_lat, pa.lng AS pasteleria_lng,
                pa.calificacion_promedio, i.existencias, i.minimo_alerta
           FROM productos pr
           JOIN pastelerias pa ON pa.id = pr.pasteleria_id
           JOIN inventario i ON i.producto_id = pr.id
           LEFT JOIN categorias c ON c.id = pr.categoria_id
          WHERE pr.pasteleria_id = ? AND pr.estado = 'publicado'
          ORDER BY pr.es_destacado DESC, pr.nombre ASC`,
        [fila.id]
      )
    ).map(productoPublico);

    const resenas = await query(
      `SELECT r.id, r.calificacion, r.comentario, r.respuesta_vendedor, r.creado_en, r.verificada,
              u.nombre AS autor
         FROM resenas r
         JOIN usuarios u ON u.id = r.autor_id
        WHERE r.pasteleria_id = ? AND r.estado = 'aprobada' AND r.tipo = 'cliente_a_pasteleria'
        ORDER BY r.creado_en DESC
        LIMIT 12`,
      [fila.id]
    );

    const lat = toFloat(req.query.lat);
    const lng = toFloat(req.query.lng);

    return res.json({
      pasteleria: pasteleriaPublica(fila, {
        horarios,
        abierto_ahora: estaAbierto(horarios),
        precio_minimo: fila.precio_minimo === null ? null : Number(fila.precio_minimo),
        precio_maximo: fila.precio_maximo === null ? null : Number(fila.precio_maximo),
        productos_disponibles: Number(fila.productos_disponibles ?? 0),
        distancia_km:
          lat !== null && lng !== null && fila.lat !== null && fila.lng !== null
            ? haversineKm(lat, lng, fila.lat, fila.lng)
            : null,
      }),
      categorias,
      productos,
      resenas,
    });
  })
);

export default router;
