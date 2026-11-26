import { execute } from '../config/db.js';

/** Recalcula la calificacion promedio de una pasteleria con las resenas aprobadas. */
export async function recalcularCalificacion(pasteleriaId) {
  await execute(
    `UPDATE pastelerias pa
        SET pa.calificacion_promedio = COALESCE((
              SELECT ROUND(AVG(r.calificacion), 2)
                FROM resenas r
               WHERE r.pasteleria_id = pa.id
                 AND r.estado = 'aprobada'
                 AND r.tipo = 'cliente_a_pasteleria'
            ), 0),
            pa.total_resenas = (
              SELECT COUNT(*)
                FROM resenas r
               WHERE r.pasteleria_id = pa.id
                 AND r.estado = 'aprobada'
                 AND r.tipo = 'cliente_a_pasteleria'
            )
      WHERE pa.id = ?`,
    [pasteleriaId]
  );
}
