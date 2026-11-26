import { Router } from 'express';
import { query } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

/** GET /api/categorias */
router.get(
  '/categorias',
  asyncHandler(async (_req, res) => {
    const categorias = await query(
      `SELECT c.id, c.nombre, c.slug, c.descripcion, c.imagen_url, c.icono, c.orden,
              (SELECT COUNT(*)
                 FROM productos pr
                 JOIN inventario i ON i.producto_id = pr.id
                 JOIN pastelerias pa ON pa.id = pr.pasteleria_id
                WHERE pr.categoria_id = c.id AND pr.estado = 'publicado'
                  AND i.existencias > 0 AND pa.estado = 'aprobada'
                  AND pa.nombre NOT LIKE '[DEMO]%') AS productos_disponibles
         FROM categorias c
        WHERE c.activa = 1
        ORDER BY c.orden ASC, c.nombre ASC`
    );
    return res.json({ categorias });
  })
);

/** GET /api/alergenos */
router.get(
  '/alergenos',
  asyncHandler(async (_req, res) => {
    const alergenos = await query('SELECT id, nombre, slug, icono, descripcion FROM alergenos ORDER BY nombre');
    return res.json({ alergenos });
  })
);

/** GET /api/ingredientes */
router.get(
  '/ingredientes',
  asyncHandler(async (_req, res) => {
    const ingredientes = await query(
      `SELECT i.id, i.nombre, i.slug, i.alergeno_id, a.nombre AS alergeno
         FROM ingredientes i
         LEFT JOIN alergenos a ON a.id = i.alergeno_id
        ORDER BY i.nombre`
    );
    return res.json({ ingredientes });
  })
);

export default router;
