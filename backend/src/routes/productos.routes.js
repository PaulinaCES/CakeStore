import { Router } from 'express';
import { query, queryOne } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { productoPublico, horarioPublico } from '../utils/serializers.js';
import {
  ordenamientoSeguro,
  paginacion,
  patronLike,
  textoONull,
  toFloat,
  estaAbierto,
} from '../utils/helpers.js';

const router = Router();

const COLUMNAS = `
  pr.id, pr.nombre, pr.slug, pr.descripcion, pr.precio, pr.precio_oferta, pr.tamano, pr.porciones,
  pr.imagen_url, pr.estado, pr.es_destacado, pr.disponible_hoy, pr.tiempo_preparacion_min,
  pr.categoria_id, c.nombre AS categoria, c.slug AS categoria_slug,
  pa.id AS pasteleria_id, pa.nombre AS pasteleria, pa.slug AS pasteleria_slug,
  pa.tipo AS pasteleria_tipo,
  pa.municipio, pa.colonia, pa.estado_geo, pa.lat AS pasteleria_lat, pa.lng AS pasteleria_lng,
  pa.calificacion_promedio, pa.envio_base,
  i.existencias, i.minimo_alerta,
  COALESCE(v.vendido, 0) AS vendidos
`;

const JOINS = `
  FROM productos pr
  JOIN pastelerias pa ON pa.id = pr.pasteleria_id AND pa.estado = 'aprobada' AND pa.nombre NOT LIKE '[DEMO]%'
  JOIN inventario i ON i.producto_id = pr.id
  LEFT JOIN categorias c ON c.id = pr.categoria_id
  LEFT JOIN (
    SELECT d.producto_id, SUM(d.cantidad) AS vendido
      FROM pedido_detalles d
      JOIN pedidos p ON p.id = d.pedido_id
     WHERE p.estado <> 'cancelado'
     GROUP BY d.producto_id
  ) v ON v.producto_id = pr.id
`;

const ORDENES = {
  relevancia: 'pr.es_destacado DESC, pa.calificacion_promedio DESC, pr.id DESC',
  populares: 'vendidos DESC, pr.es_destacado DESC, pa.calificacion_promedio DESC',
  precio_asc: 'COALESCE(pr.precio_oferta, pr.precio) ASC',
  precio_desc: 'COALESCE(pr.precio_oferta, pr.precio) DESC',
  novedad: 'pr.creado_en DESC',
  nombre: 'pr.nombre ASC',
};

function construirCondiciones(filtros) {
  const condiciones = ["pr.estado = 'publicado'"];
  const parametros = [];

  const busqueda = textoONull(filtros.busqueda);
  if (busqueda) {
    const patron = patronLike(busqueda.toLowerCase());
    condiciones.push(`(
      LOWER(pr.nombre) LIKE ?
      OR LOWER(COALESCE(pr.descripcion, '')) LIKE ?
      OR LOWER(COALESCE(c.nombre, '')) LIKE ?
      OR LOWER(COALESCE(c.slug, '')) LIKE ?
      OR LOWER(COALESCE(c.descripcion, '')) LIKE ?
      OR LOWER(COALESCE(pa.nombre, '')) LIKE ?
      OR EXISTS (
        SELECT 1
          FROM producto_ingredientes pi_busqueda
          JOIN ingredientes i_busqueda ON i_busqueda.id = pi_busqueda.ingrediente_id
         WHERE pi_busqueda.producto_id = pr.id
           AND LOWER(i_busqueda.nombre) LIKE ?
      )
    )`);
    parametros.push(patron, patron, patron, patron, patron, patron, patron);
  }

  const categoria = textoONull(filtros.categoria);
  if (categoria) {
    condiciones.push('c.slug = ?');
    parametros.push(categoria);
  }

  const pasteleriaId = toFloat(filtros.pasteleria_id);
  if (pasteleriaId !== null) {
    condiciones.push('pr.pasteleria_id = ?');
    parametros.push(pasteleriaId);
  }

  const pasteleriaSlug = textoONull(filtros.pasteleria_slug);
  if (pasteleriaSlug) {
    condiciones.push('pa.slug = ?');
    parametros.push(pasteleriaSlug);
  }

  const precioMin = toFloat(filtros.precio_min);
  if (precioMin !== null) {
    condiciones.push('COALESCE(pr.precio_oferta, pr.precio) >= ?');
    parametros.push(precioMin);
  }

  const precioMax = toFloat(filtros.precio_max);
  if (precioMax !== null) {
    condiciones.push('COALESCE(pr.precio_oferta, pr.precio) <= ?');
    parametros.push(precioMax);
  }

  if (String(filtros.solo_disponibles) === 'true') {
    condiciones.push('i.existencias > 0');
  }

  if (String(filtros.destacados) === 'true') {
    condiciones.push('pr.es_destacado = 1');
  }

  if (String(filtros.disponible_hoy) === 'true') {
    condiciones.push('pr.disponible_hoy = 1');
  }

  const municipio = textoONull(filtros.municipio);
  if (municipio) {
    const patron = patronLike(municipio);
    condiciones.push('(pa.municipio LIKE ? OR pa.estado_geo LIKE ?)');
    parametros.push(patron, patron);
  }

  const tipo = textoONull(filtros.tipo);
  if (tipo === 'comercial' || tipo === 'independiente') {
    condiciones.push('pa.tipo = ?');
    parametros.push(tipo);
  }

  return { where: condiciones.join(' AND '), parametros };
}

async function adjuntarIngredientes(filas) {
  const ids = [...new Set(filas.map((fila) => Number(fila.id)).filter(Number.isInteger))];
  if (ids.length === 0) return filas;

  const marcadores = ids.map(() => '?').join(',');
  const ingredientes = await query(
    `SELECT pi.producto_id, i.id, i.nombre
       FROM producto_ingredientes pi
       JOIN ingredientes i ON i.id = pi.ingrediente_id
      WHERE pi.producto_id IN (${marcadores})
      ORDER BY i.nombre`,
    ids
  );

  return filas.map((fila) =>
    productoPublico({
      ...fila,
      ingredientes: ingredientes
        .filter((ingrediente) => Number(ingrediente.producto_id) === Number(fila.id))
        .map(({ id, nombre }) => ({ id, nombre })),
    })
  );
}

// Rutas fijas primero (para no chocar con /:id)
/** GET /api/productos/populares */
router.get(
  '/populares',
  asyncHandler(async (req, res) => {
    const limite = Math.min(Number(req.query.limite) || 8, 20);
    const filas = await query(
      `SELECT ${COLUMNAS} ${JOINS}
        WHERE pr.estado = 'publicado' AND i.existencias > 0
        ORDER BY vendidos DESC, pr.es_destacado DESC, pa.calificacion_promedio DESC
        LIMIT ${limite}`
    );
    return res.json({ productos: await adjuntarIngredientes(filas) });
  })
);

/** GET /api/productos/disponibles-hoy */
router.get(
  '/disponibles-hoy',
  asyncHandler(async (req, res) => {
    const limite = Math.min(Number(req.query.limite) || 8, 20);
    const filas = await query(
      `SELECT ${COLUMNAS} ${JOINS}
        WHERE pr.estado = 'publicado' AND pr.disponible_hoy = 1 AND i.existencias > 0
        ORDER BY pr.es_destacado DESC, RAND()
        LIMIT ${limite}`
    );
    return res.json({ productos: await adjuntarIngredientes(filas) });
  })
);

/** GET /api/productos */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { where, parametros } = construirCondiciones(req.query);
    const { pagina, limite, offset } = paginacion(req.query, 12, 48);
    const orden = ordenamientoSeguro(ORDENES, req.query.orden, 'relevancia');

    const filas = await query(
      `SELECT ${COLUMNAS} ${JOINS} WHERE ${where} ORDER BY ${orden} LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );
    const { total } = await queryOne(
      `SELECT COUNT(*) AS total ${JOINS} WHERE ${where}`,
      parametros
    );

    return res.json({
      productos: await adjuntarIngredientes(filas),
      paginacion: {
        total: Number(total),
        pagina,
        limite,
        total_paginas: Math.max(1, Math.ceil(Number(total) / limite)),
      },
    });
  })
);

/** GET /api/productos/:id */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Identificador de producto invalido.' });
    }

    const fila = await queryOne(`SELECT ${COLUMNAS} ${JOINS} WHERE pr.id = ? LIMIT 1`, [id]);
    if (!fila) {
      return res.status(404).json({ error: 'El producto solicitado no existe o no esta disponible.' });
    }

    const ingredientes = await query(
      `SELECT i.id, i.nombre, i.slug, a.id AS alergeno_id, a.nombre AS alergeno
         FROM producto_ingredientes pi
         JOIN ingredientes i ON i.id = pi.ingrediente_id
         LEFT JOIN alergenos a ON a.id = i.alergeno_id
        WHERE pi.producto_id = ?
        ORDER BY a.nombre IS NULL, a.nombre, i.nombre`,
      [id]
    );

    const alergenos = await query(
      `SELECT a.id, a.nombre, a.slug, a.icono
         FROM producto_alergenos pa2
         JOIN alergenos a ON a.id = pa2.alergeno_id
        WHERE pa2.producto_id = ?
        ORDER BY a.nombre`,
      [id]
    );

    const horarios = (
      await query(
        `SELECT dia_semana, abre, cierra, cerrado FROM horarios_pasteleria
          WHERE pasteleria_id = ? ORDER BY dia_semana`,
        [fila.pasteleria_id]
      )
    ).map(horarioPublico);

    const similares = (
      await query(
        `SELECT ${COLUMNAS} ${JOINS}
          WHERE pr.pasteleria_id = ? AND pr.id <> ? AND pr.estado = 'publicado' AND i.existencias > 0
          ORDER BY RAND() LIMIT 4`,
        [fila.pasteleria_id, id]
      )
    ).map(productoPublico);

    return res.json({
      producto: productoPublico({ ...fila, ingredientes, alergenos }),
      pasteleria: {
        id: fila.pasteleria_id,
        nombre: fila.pasteleria,
        slug: fila.pasteleria_slug,
        municipio: fila.municipio,
        colonia: fila.colonia,
        tipo: fila.pasteleria_tipo,
        ubicacion_exacta: fila.pasteleria_lat !== null && fila.pasteleria_lng !== null,
        estado_geo: fila.estado_geo,
        lat: fila.pasteleria_lat === null ? null : Number(fila.pasteleria_lat),
        lng: fila.pasteleria_lng === null ? null : Number(fila.pasteleria_lng),
        calificacion_promedio: Number(fila.calificacion_promedio ?? 0),
        envio_base: Number(fila.envio_base ?? 0),
        horarios,
        abierto_ahora: estaAbierto(horarios),
      },
      similares,
    });
  })
);

export default router;
