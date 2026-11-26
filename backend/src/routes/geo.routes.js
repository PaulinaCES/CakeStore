import { Router } from 'express';
import { query } from 'express-validator';
import { query as dbQuery } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validar } from '../middleware/validate.js';
import { geocodificar, geocodificarInverso } from '../services/geo.js';

const router = Router();

/**
 * GET /api/geo/geocode?q=texto
 * Busca coordenadas usando Nominatim (OpenStreetMap). Respeta la politica
 * de uso del servicio: una peticion por segundo y User-Agent identificable.
 */
router.get(
  '/geocode',
  [query('q').trim().isLength({ min: 3, max: 120 }).withMessage('Escriba al menos 3 caracteres.')],
  validar,
  asyncHandler(async (req, res) => {
    try {
      const resultados = await geocodificar(req.query.q);
      return res.json({ resultados });
    } catch (error) {
      return res.status(502).json({
        error: 'No fue posible consultar el servicio de mapas en este momento.',
        detalle: error.message,
        resultados: [],
      });
    }
  })
);

/** GET /api/geo/reverse?lat=&lng= (direccion aproximada) */
router.get(
  '/reverse',
  [
    query('lat').isFloat({ min: -90, max: 90 }).withMessage('Latitud invalida.'),
    query('lng').isFloat({ min: -180, max: 180 }).withMessage('Longitud invalida.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    try {
      const resultado = await geocodificarInverso(req.query.lat, req.query.lng);
      return res.json({ resultado });
    } catch (error) {
      return res.status(502).json({ error: 'No fue posible obtener la direccion.', detalle: error.message });
    }
  })
);

/**
 * GET /api/geo/localidades
 * Localidades (municipio + estado) donde ya existen pastelerias aprobadas.
 * Permite "buscar por localidad" sin depender de servicios externos.
 */
router.get(
  '/localidades',
  asyncHandler(async (_req, res) => {
    const localidades = await dbQuery(
      `SELECT municipio, estado_geo, COUNT(*) AS pastelerias
         FROM pastelerias
        WHERE estado = 'aprobada' AND municipio IS NOT NULL AND nombre NOT LIKE '[DEMO]%'
        GROUP BY municipio, estado_geo
        ORDER BY pastelerias DESC, municipio ASC
        LIMIT 100`
    );
    return res.json({ localidades });
  })
);

export default router;
