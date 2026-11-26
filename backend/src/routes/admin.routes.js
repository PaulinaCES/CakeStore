import { Router } from 'express';
import { body, param } from 'express-validator';
import { execute, query, queryOne } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validar } from '../middleware/validate.js';
import { crearError, etiquetaEstado } from '../middleware/error.js';
import { recalcularCalificacion } from '../services/ratings.js';
import { notificarEnApp } from '../services/notifications.js';
import { paginacion, ordenamientoSeguro, patronLike, textoONull } from '../utils/helpers.js';

const router = Router();

// Todo el modulo exige sesion de administrador.
router.use(requireAuth, requireRole('admin'));

/* ------------------------------------------------------------------ */
/* Resumen y estadisticas                                              */
/* ------------------------------------------------------------------ */

/** GET /api/admin/resumen (tarjetas del panel) */
router.get(
  '/resumen',
  asyncHandler(async (_req, res) => {
    const usuarios = await query(
      `SELECT rol, COUNT(*) AS total,
              SUM(estado = 'suspendido') AS suspendidos
         FROM usuarios GROUP BY rol`
    );
    const { total_usuarios } = await queryOne('SELECT COUNT(*) AS total_usuarios FROM usuarios');
    const { usuarios_nuevos_mes } = await queryOne(
      `SELECT COUNT(*) AS usuarios_nuevos_mes FROM usuarios
        WHERE YEAR(creado_en) = YEAR(NOW()) AND MONTH(creado_en) = MONTH(NOW())`
    );

    const pastelerias = await query(
      'SELECT estado, COUNT(*) AS total FROM pastelerias GROUP BY estado'
    );

    const pedidos = await query(
      'SELECT estado, COUNT(*) AS total FROM pedidos GROUP BY estado'
    );
    const { ventas_totales, pedidos_totales } = await queryOne(
      `SELECT COALESCE(SUM(CASE WHEN estado = 'entregado' THEN total ELSE 0 END), 0) AS ventas_totales,
              COUNT(*) AS pedidos_totales
         FROM pedidos`
    );

    const { resenas_pendientes } = await queryOne(
      "SELECT COUNT(*) AS resenas_pendientes FROM resenas WHERE estado = 'pendiente'"
    );
    const { encargos_activos } = await queryOne(
      "SELECT COUNT(*) AS encargos_activos FROM encargos WHERE estado NOT IN ('entregado', 'cancelado')"
    );
    const { productos_total, productos_agotados } = await queryOne(
      `SELECT COUNT(*) AS productos_total,
              SUM(i.existencias <= 0) AS productos_agotados
         FROM productos pr JOIN inventario i ON i.producto_id = pr.id`
    );
    const { mensajes_nuevos } = await queryOne(
      'SELECT COUNT(*) AS mensajes_nuevos FROM mensajes_contacto WHERE atendido = 0'
    );

    return res.json({
      usuarios: {
        total: Number(total_usuarios),
        nuevos_mes: Number(usuarios_nuevos_mes),
        por_rol: usuarios.map((fila) => ({
          rol: fila.rol,
          total: Number(fila.total),
          suspendidos: Number(fila.suspendidos),
        })),
      },
      pastelerias: pastelerias.map((fila) => ({
        estado: fila.estado,
        total: Number(fila.total),
      })),
      pedidos: {
        total: Number(pedidos_totales),
        ventas_totales: Number(ventas_totales),
        por_estado: pedidos.map((fila) => ({
          estado: fila.estado,
          etiqueta: etiquetaEstado(fila.estado),
          total: Number(fila.total),
        })),
      },
      productos: {
        total: Number(productos_total),
        agotados: Number(productos_agotados ?? 0),
      },
      resenas_pendientes: Number(resenas_pendientes),
      encargos_activos: Number(encargos_activos),
      mensajes_nuevos: Number(mensajes_nuevos),
    });
  })
);

/** GET /api/admin/estadisticas (series para graficas) */
router.get(
  '/estadisticas',
  asyncHandler(async (_req, res) => {
    const ventasPorMes = await query(
      `SELECT DATE_FORMAT(creado_en, '%Y-%m') AS periodo,
              COUNT(*) AS pedidos,
              COALESCE(SUM(CASE WHEN estado = 'entregado' THEN total ELSE 0 END), 0) AS ventas
         FROM pedidos
        WHERE creado_en >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
        GROUP BY periodo
        ORDER BY periodo ASC`
    );

    const usuariosPorMes = await query(
      `SELECT DATE_FORMAT(creado_en, '%Y-%m') AS periodo, COUNT(*) AS total
         FROM usuarios
        WHERE creado_en >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
        GROUP BY periodo
        ORDER BY periodo ASC`
    );

    const topPastelerias = await query(
      `SELECT pa.id, pa.nombre, pa.municipio, pa.estado_geo,
              COUNT(p.id) AS pedidos,
              COALESCE(SUM(CASE WHEN p.estado = 'entregado' THEN p.total ELSE 0 END), 0) AS ventas,
              pa.calificacion_promedio, pa.total_resenas
         FROM pastelerias pa
         LEFT JOIN pedidos p ON p.pasteleria_id = pa.id
        WHERE pa.estado = 'aprobada'
        GROUP BY pa.id
        ORDER BY ventas DESC
        LIMIT 10`
    );

    const categorias = await query(
      `SELECT c.id, c.nombre,
              COUNT(d.id) AS unidades,
              COALESCE(SUM(d.subtotal), 0) AS ventas
         FROM categorias c
         LEFT JOIN productos pr ON pr.categoria_id = c.id
         LEFT JOIN pedido_detalles d ON d.producto_id = pr.id
        GROUP BY c.id
        ORDER BY ventas DESC`
    );

    return res.json({ ventas_por_mes: ventasPorMes, usuarios_por_mes: usuariosPorMes, top_pastelerias: topPastelerias, categorias });
  })
);

/* ------------------------------------------------------------------ */
/* Usuarios                                                            */
/* ------------------------------------------------------------------ */

const ORDEN_USUARIOS = {
  recientes: 'u.creado_en DESC',
  nombre: 'u.nombre ASC',
  rol: 'u.rol ASC, u.nombre ASC',
};

/** GET /api/admin/usuarios?rol=&estado=&buscar=&orden=&pagina= */
router.get(
  '/usuarios',
  asyncHandler(async (req, res) => {
    const { pagina, limite, offset } = paginacion(req.query, 15, 60);
    const condiciones = ['1 = 1'];
    const parametros = [];

    if (textoONull(req.query.rol)) {
      condiciones.push('u.rol = ?');
      parametros.push(req.query.rol);
    }
    if (textoONull(req.query.estado)) {
      condiciones.push('u.estado = ?');
      parametros.push(req.query.estado);
    }
    if (textoONull(req.query.buscar)) {
      condiciones.push('(u.nombre LIKE ? ESCAPE "\\\\" OR u.email LIKE ? ESCAPE "\\\\")');
      const patron = patronLike(req.query.buscar);
      parametros.push(patron, patron);
    }

    const where = condiciones.join(' AND ');
    const orden = ordenamientoSeguro(ORDEN_USUARIOS, req.query.orden, 'recientes');

    const usuarios = await query(
      `SELECT u.id, u.nombre, u.email, u.telefono, u.rol, u.estado, u.municipio, u.estado_geo,
              u.ultimo_acceso, u.creado_en,
              (SELECT COUNT(*) FROM pedidos p WHERE p.cliente_id = u.id) AS pedidos_como_cliente,
              (SELECT COUNT(*) FROM pastelerias pa WHERE pa.usuario_id = u.id) AS pastelerias
         FROM usuarios u
        WHERE ${where}
        ORDER BY ${orden}
        LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );
    const { total } = await queryOne(`SELECT COUNT(*) AS total FROM usuarios u WHERE ${where}`, parametros);

    return res.json({
      usuarios,
      paginacion: { total: Number(total), pagina, limite, total_paginas: Math.ceil(Number(total) / limite) },
    });
  })
);

/** GET /api/admin/usuarios/:id */
router.get(
  '/usuarios/:id',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const usuario = await queryOne(
      `SELECT id, nombre, email, telefono, rol, estado, calle, colonia, municipio, estado_geo,
              codigo_postal, lat, lng, acepta_correos, email_verificado, ultimo_acceso, creado_en
         FROM usuarios WHERE id = ? LIMIT 1`,
      [Number(req.params.id)]
    );
    if (!usuario) throw crearError(404, 'El usuario no existe.');

    const pastelerias = await query(
      `SELECT id, nombre, slug, estado, municipio, estado_geo, calificacion_promedio, total_resenas, creado_en
         FROM pastelerias WHERE usuario_id = ?`,
      [usuario.id]
    );
    const pedidos = await query(
      `SELECT p.id, p.folio, p.estado, p.total, p.creado_en, pa.nombre AS pasteleria
         FROM pedidos p JOIN pastelerias pa ON pa.id = p.pasteleria_id
        WHERE p.cliente_id = ?
        ORDER BY p.creado_en DESC LIMIT 20`,
      [usuario.id]
    );

    return res.json({ usuario, pastelerias, pedidos });
  })
);

/** PUT /api/admin/usuarios/:id/estado (suspender / reactivar) */
router.put(
  '/usuarios/:id/estado',
  [
    param('id').isInt({ min: 1 }),
    body('estado').isIn(['activo', 'suspendido']).withMessage('Estado no valido.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const usuario = await queryOne('SELECT id, rol FROM usuarios WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!usuario) throw crearError(404, 'El usuario no existe.');

    if (req.body.estado === 'suspendido') {
      if (usuario.id === req.user.id) {
        throw crearError(409, 'No puede suspender su propia cuenta.', 'AUTO_SUSPENSION');
      }
      if (usuario.rol === 'admin') {
        const { admins_activos } = await queryOne(
          "SELECT COUNT(*) AS admins_activos FROM usuarios WHERE rol = 'admin' AND estado = 'activo'"
        );
        if (Number(admins_activos) <= 1) {
          throw crearError(409, 'Debe existir al menos un administrador activo.', 'ULTIMO_ADMIN');
        }
      }
    }

    await execute('UPDATE usuarios SET estado = ? WHERE id = ?', [req.body.estado, usuario.id]);
    return res.json({ mensaje: `Cuenta ${req.body.estado === 'activo' ? 'reactivada' : 'suspendida'}.` });
  })
);

/** PUT /api/admin/usuarios/:id/rol (cambiar el rol del usuario) */
router.put(
  '/usuarios/:id/rol',
  [
    param('id').isInt({ min: 1 }),
    body('rol').isIn(['admin', 'vendedor', 'cliente']).withMessage('Rol no valido.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const usuario = await queryOne('SELECT id, rol FROM usuarios WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!usuario) throw crearError(404, 'El usuario no existe.');

    if (usuario.rol === 'admin' && req.body.rol !== 'admin') {
      const { admins_activos } = await queryOne(
        "SELECT COUNT(*) AS admins_activos FROM usuarios WHERE rol = 'admin' AND estado = 'activo'"
      );
      if (Number(admins_activos) <= 1) {
        throw crearError(409, 'Debe existir al menos un administrador activo.', 'ULTIMO_ADMIN');
      }
    }

    await execute('UPDATE usuarios SET rol = ? WHERE id = ?', [req.body.rol, usuario.id]);
    return res.json({ mensaje: 'Rol actualizado.', rol: req.body.rol });
  })
);

/** DELETE /api/admin/usuarios/:id */
router.delete(
  '/usuarios/:id',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const usuario = await queryOne('SELECT id, rol FROM usuarios WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!usuario) throw crearError(404, 'El usuario no existe.');
    if (usuario.id === req.user.id) {
      throw crearError(409, 'No puede eliminar su propia cuenta.', 'AUTO_ELIMINACION');
    }
    if (usuario.rol === 'admin') {
      const { admins_activos } = await queryOne(
        "SELECT COUNT(*) AS admins_activos FROM usuarios WHERE rol = 'admin' AND estado = 'activo'"
      );
      if (Number(admins_activos) <= 1) {
        throw crearError(409, 'Debe existir al menos un administrador activo.', 'ULTIMO_ADMIN');
      }
    }

    try {
      await execute('DELETE FROM usuarios WHERE id = ?', [usuario.id]);
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        throw crearError(
          409,
          'No se puede eliminar: el usuario tiene pedidos u operaciones registradas. Suspenda la cuenta en su lugar.',
          'USUARIO_CON_DATOS'
        );
      }
      throw error;
    }
    return res.json({ mensaje: 'Usuario eliminado.' });
  })
);

/* ------------------------------------------------------------------ */
/* Pastelerias                                                         */
/* ------------------------------------------------------------------ */

const ORDEN_PASTELERIAS = {
  recientes: 'pa.creado_en DESC',
  nombre: 'pa.nombre ASC',
  calificacion: 'pa.calificacion_promedio DESC',
};

/** GET /api/admin/pastelerias?estado=&tipo=&buscar=&pagina= */
router.get(
  '/pastelerias',
  asyncHandler(async (req, res) => {
    const { pagina, limite, offset } = paginacion(req.query, 15, 60);
    const condiciones = ['1 = 1'];
    const parametros = [];

    if (textoONull(req.query.estado)) {
      condiciones.push('pa.estado = ?');
      parametros.push(req.query.estado);
    }
    if (textoONull(req.query.tipo)) {
      condiciones.push('pa.tipo = ?');
      parametros.push(req.query.tipo);
    }
    if (textoONull(req.query.buscar)) {
      condiciones.push('(pa.nombre LIKE ? ESCAPE "\\\\" OR pa.municipio LIKE ? ESCAPE "\\\\")');
      const patron = patronLike(req.query.buscar);
      parametros.push(patron, patron);
    }

    const where = condiciones.join(' AND ');
    const orden = ordenamientoSeguro(ORDEN_PASTELERIAS, req.query.orden, 'recientes');

    const pastelerias = await query(
      `SELECT pa.id, pa.nombre, pa.slug, pa.tipo, pa.estado, pa.motivo_rechazo, pa.municipio, pa.estado_geo,
              pa.lat, pa.lng, pa.calificacion_promedio, pa.total_resenas, pa.creado_en, pa.aprobada_en,
              u.id AS propietario_id, u.nombre AS propietario, u.email AS propietario_email,
              (SELECT COUNT(*) FROM productos pr WHERE pr.pasteleria_id = pa.id) AS productos
         FROM pastelerias pa
         JOIN usuarios u ON u.id = pa.usuario_id
        WHERE ${where}
        ORDER BY ${orden}
        LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );
    const { total } = await queryOne(
      `SELECT COUNT(*) AS total FROM pastelerias pa WHERE ${where}`,
      parametros
    );

    return res.json({
      pastelerias: pastelerias.map((p) => ({ ...p, calificacion_promedio: Number(p.calificacion_promedio) })),
      paginacion: { total: Number(total), pagina, limite, total_paginas: Math.ceil(Number(total) / limite) },
    });
  })
);

/** GET /api/admin/pastelerias/:id */
router.get(
  '/pastelerias/:id',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const pasteleria = await queryOne(
      `SELECT pa.*, u.nombre AS propietario, u.email AS propietario_email, u.telefono AS propietario_telefono
         FROM pastelerias pa JOIN usuarios u ON u.id = pa.usuario_id
        WHERE pa.id = ? LIMIT 1`,
      [Number(req.params.id)]
    );
    if (!pasteleria) throw crearError(404, 'La pasteleria no existe.');

    const horarios = await query(
      'SELECT dia_semana, abre, cierra, cerrado FROM horarios_pasteleria WHERE pasteleria_id = ? ORDER BY dia_semana',
      [pasteleria.id]
    );
    const productos = await query(
      `SELECT pr.id, pr.nombre, pr.precio, pr.estado, i.existencias, c.nombre AS categoria
         FROM productos pr
         LEFT JOIN categorias c ON c.id = pr.categoria_id
         LEFT JOIN inventario i ON i.producto_id = pr.id
        WHERE pr.pasteleria_id = ?
        ORDER BY pr.nombre`,
      [pasteleria.id]
    );

    return res.json({ pasteleria, horarios, productos });
  })
);

/** Lista blanca de campos editables por el administrador. */
const CAMPOS_EDITABLES = {
  nombre: 'nombre',
  descripcion: 'descripcion',
  tipo: 'tipo',
  telefono: 'telefono',
  whatsapp: 'whatsapp',
  email: 'email',
  sitio_web: 'sitio_web',
  calle: 'calle',
  numero: 'numero',
  colonia: 'colonia',
  municipio: 'municipio',
  estado_geo: 'estado_geo',
  codigo_postal: 'codigo_postal',
  lat: 'lat',
  lng: 'lng',
  logo_url: 'logo_url',
  portada_url: 'portada_url',
  tiempo_preparacion_min: 'tiempo_preparacion_min',
  envio_base: 'envio_base',
  acepta_encargos: 'acepta_encargos',
};

/** PUT /api/admin/pastelerias/:id (editar cualquier establecimiento) */
router.put(
  '/pastelerias/:id',
  [
    param('id').isInt({ min: 1 }),
    body('nombre').optional().trim().isLength({ min: 3, max: 160 }),
    body('tipo').optional().isIn(['comercial', 'independiente']),
    body('lat').optional().isFloat({ min: -90, max: 90 }),
    body('lng').optional().isFloat({ min: -180, max: 180 }),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const pasteleria = await queryOne('SELECT id FROM pastelerias WHERE id = ? LIMIT 1', [
      Number(req.params.id),
    ]);
    if (!pasteleria) throw crearError(404, 'La pasteleria no existe.');

    const asignaciones = [];
    const valores = [];
    for (const [campo, columna] of Object.entries(CAMPOS_EDITABLES)) {
      if (req.body[campo] === undefined) continue;
      asignaciones.push(`${columna} = ?`);
      if (campo === 'acepta_encargos') {
        valores.push(req.body[campo] ? 1 : 0);
      } else if (campo === 'lat' || campo === 'lng' || campo === 'envio_base') {
        valores.push(Number(req.body[campo]));
      } else if (campo === 'tiempo_preparacion_min') {
        valores.push(Number.parseInt(req.body[campo], 10) || null);
      } else {
        valores.push(textoONull(req.body[campo]));
      }
    }

    if (asignaciones.length === 0) {
      throw crearError(400, 'No envio ningun campo para actualizar.', 'SIN_CAMBIOS');
    }

    valores.push(pasteleria.id);
    await execute(`UPDATE pastelerias SET ${asignaciones.join(', ')} WHERE id = ?`, valores);
    return res.json({ mensaje: 'Establecimiento actualizado.' });
  })
);

/** PUT /api/admin/pastelerias/:id/aprobar */
router.put(
  '/pastelerias/:id/aprobar',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const pasteleria = await queryOne('SELECT * FROM pastelerias WHERE id = ? LIMIT 1', [
      Number(req.params.id),
    ]);
    if (!pasteleria) throw crearError(404, 'La pasteleria no existe.');

    await execute(
      "UPDATE pastelerias SET estado = 'aprobada', motivo_rechazo = NULL, aprobada_en = NOW() WHERE id = ?",
      [pasteleria.id]
    );

    await notificarEnApp({
      usuarioId: pasteleria.usuario_id,
      tipo: 'pasteleria_aprobada',
      titulo: 'Tu pasteleria fue aprobada',
      mensaje: `${pasteleria.nombre} ya forma parte de CakeStore.`,
    });

    return res.json({ mensaje: 'Establecimiento aprobado.' });
  })
);

/** PUT /api/admin/pastelerias/:id/rechazar */
router.put(
  '/pastelerias/:id/rechazar',
  [
    param('id').isInt({ min: 1 }),
    body('motivo').trim().isLength({ min: 3, max: 255 }).withMessage('Escriba el motivo del rechazo.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const pasteleria = await queryOne('SELECT * FROM pastelerias WHERE id = ? LIMIT 1', [
      Number(req.params.id),
    ]);
    if (!pasteleria) throw crearError(404, 'La pasteleria no existe.');

    await execute("UPDATE pastelerias SET estado = 'rechazada', motivo_rechazo = ? WHERE id = ?", [
      req.body.motivo,
      pasteleria.id,
    ]);

    await notificarEnApp({
      usuarioId: pasteleria.usuario_id,
      tipo: 'pasteleria_rechazada',
      titulo: 'Tu pasteleria no fue aprobada',
      mensaje: `Motivo: ${req.body.motivo}`,
    });

    return res.json({ mensaje: 'Establecimiento rechazado.' });
  })
);

/** PUT /api/admin/pastelerias/:id/estado (suspender / reactivar) */
router.put(
  '/pastelerias/:id/estado',
  [
    param('id').isInt({ min: 1 }),
    body('estado').isIn(['aprobada', 'suspendida']).withMessage('Estado no valido.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const pasteleria = await queryOne('SELECT id FROM pastelerias WHERE id = ? LIMIT 1', [
      Number(req.params.id),
    ]);
    if (!pasteleria) throw crearError(404, 'La pasteleria no existe.');

    await execute('UPDATE pastelerias SET estado = ? WHERE id = ?', [req.body.estado, pasteleria.id]);
    return res.json({ mensaje: `Establecimiento ${req.body.estado === 'aprobada' ? 'reactivado' : 'suspendido'}.` });
  })
);

/** DELETE /api/admin/pastelerias/:id */
router.delete(
  '/pastelerias/:id',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const pasteleria = await queryOne('SELECT id FROM pastelerias WHERE id = ? LIMIT 1', [
      Number(req.params.id),
    ]);
    if (!pasteleria) throw crearError(404, 'La pasteleria no existe.');

    try {
      await execute('DELETE FROM pastelerias WHERE id = ?', [pasteleria.id]);
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        throw crearError(
          409,
          'No se puede eliminar: el establecimiento tiene pedidos registrados. Suspenda el establecimiento en su lugar.',
          'PASTELERIA_CON_PEDIDOS'
        );
      }
      throw error;
    }
    return res.json({ mensaje: 'Establecimiento eliminado.' });
  })
);

/* ------------------------------------------------------------------ */
/* Moderacion de resenas                                               */
/* ------------------------------------------------------------------ */

const ORDEN_RESENAS = {
  recientes: 'r.creado_en DESC',
  calificacion: 'r.calificacion DESC, r.creado_en DESC',
};

/** GET /api/admin/resenas?estado=&tipo=&pagina= */
router.get(
  '/resenas',
  asyncHandler(async (req, res) => {
    const { pagina, limite, offset } = paginacion(req.query, 15, 60);
    const condiciones = ['1 = 1'];
    const parametros = [];

    if (textoONull(req.query.estado)) {
      condiciones.push('r.estado = ?');
      parametros.push(req.query.estado);
    }
    if (textoONull(req.query.tipo)) {
      condiciones.push('r.tipo = ?');
      parametros.push(req.query.tipo);
    }

    const where = condiciones.join(' AND ');
    const orden = ordenamientoSeguro(ORDEN_RESENAS, req.query.orden, 'recientes');

    const resenas = await query(
      `SELECT r.id, r.calificacion, r.comentario, r.tipo, r.estado, r.verificada,
              r.respuesta_vendedor, r.creado_en, r.pedido_id,
              autor.nombre AS autor, autor.email AS autor_email,
              pa.id AS pasteleria_id, pa.nombre AS pasteleria,
              dest.nombre AS destinatario
         FROM resenas r
         JOIN usuarios autor ON autor.id = r.autor_id
         JOIN pastelerias pa ON pa.id = r.pasteleria_id
         LEFT JOIN usuarios dest ON dest.id = r.destinatario_id
        WHERE ${where}
        ORDER BY ${orden}
        LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );
    const { total } = await queryOne(`SELECT COUNT(*) AS total FROM resenas r WHERE ${where}`, parametros);

    return res.json({
      resenas,
      paginacion: { total: Number(total), pagina, limite, total_paginas: Math.ceil(Number(total) / limite) },
    });
  })
);

/** PUT /api/admin/resenas/:id/estado (aprobar / rechazar) */
router.put(
  '/resenas/:id/estado',
  [
    param('id').isInt({ min: 1 }),
    body('estado').isIn(['aprobada', 'rechazada', 'pendiente']).withMessage('Estado no valido.'),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const resena = await queryOne('SELECT * FROM resenas WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!resena) throw crearError(404, 'La resena no existe.');

    await execute('UPDATE resenas SET estado = ?, moderada_por = ?, moderada_en = NOW() WHERE id = ?', [
      req.body.estado,
      req.user.id,
      resena.id,
    ]);

    if (resena.tipo === 'cliente_a_pasteleria') {
      await recalcularCalificacion(resena.pasteleria_id);
    }

    if (req.body.estado === 'rechazada') {
      await notificarEnApp({
        usuarioId: resena.autor_id,
        tipo: 'resena_rechazada',
        titulo: 'Tu resena no fue publicada',
        mensaje: 'Una de tus resenas no cumple con las normas de la comunidad y fue retirada.',
      });
    }

    return res.json({ mensaje: 'Resena moderada.' });
  })
);

/** DELETE /api/admin/resenas/:id */
router.delete(
  '/resenas/:id',
  [param('id').isInt({ min: 1 })],
  validar,
  asyncHandler(async (req, res) => {
    const resena = await queryOne('SELECT * FROM resenas WHERE id = ? LIMIT 1', [Number(req.params.id)]);
    if (!resena) throw crearError(404, 'La resena no existe.');

    await execute('DELETE FROM resenas WHERE id = ?', [resena.id]);
    if (resena.tipo === 'cliente_a_pasteleria') {
      await recalcularCalificacion(resena.pasteleria_id);
    }
    return res.json({ mensaje: 'Resena eliminada.' });
  })
);

/* ------------------------------------------------------------------ */
/* Pedidos y encargos (vista global)                                   */
/* ------------------------------------------------------------------ */

/** GET /api/admin/pedidos?estado=&pagina= */
router.get(
  '/pedidos',
  asyncHandler(async (req, res) => {
    const { pagina, limite, offset } = paginacion(req.query, 15, 60);
    const condiciones = ['1 = 1'];
    const parametros = [];

    if (textoONull(req.query.estado)) {
      condiciones.push('p.estado = ?');
      parametros.push(req.query.estado);
    }
    if (textoONull(req.query.buscar)) {
      condiciones.push('(p.folio LIKE ? ESCAPE "\\\\" OR u.nombre LIKE ? ESCAPE "\\\\")');
      const patron = patronLike(req.query.buscar);
      parametros.push(patron, patron);
    }

    const where = condiciones.join(' AND ');

    const pedidos = await query(
      `SELECT p.id, p.folio, p.estado, p.tipo_entrega, p.total, p.fecha_entrega, p.nota_cliente, p.creado_en,
              u.nombre AS cliente, u.telefono AS cliente_telefono, pa.nombre AS pasteleria
         FROM pedidos p
         JOIN usuarios u ON u.id = p.cliente_id
         JOIN pastelerias pa ON pa.id = p.pasteleria_id
        WHERE ${where}
        ORDER BY p.creado_en DESC
        LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );
    const { total } = await queryOne(
      `SELECT COUNT(*) AS total FROM pedidos p JOIN usuarios u ON u.id = p.cliente_id WHERE ${where}`,
      parametros
    );

    return res.json({
      pedidos: pedidos.map((p) => ({ ...p, etiqueta_estado: etiquetaEstado(p.estado) })),
      paginacion: { total: Number(total), pagina, limite, total_paginas: Math.ceil(Number(total) / limite) },
    });
  })
);

/** GET /api/admin/encargos?estado= */
router.get(
  '/encargos',
  asyncHandler(async (req, res) => {
    const condiciones = ['1 = 1'];
    const parametros = [];
    if (textoONull(req.query.estado)) {
      condiciones.push('e.estado = ?');
      parametros.push(req.query.estado);
    }

    const encargos = await query(
      `SELECT e.id, e.folio, e.titulo, e.cliente_nombre, e.cliente_email, e.fecha_entrega,
              e.estado, e.total, e.anticipo, e.saldo, pa.nombre AS pasteleria
         FROM encargos e
         JOIN pastelerias pa ON pa.id = e.pasteleria_id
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

/* ------------------------------------------------------------------ */
/* Mensajes de contacto                                                */
/* ------------------------------------------------------------------ */

/** GET /api/admin/contacto?atendido=&pagina= */
router.get(
  '/contacto',
  asyncHandler(async (req, res) => {
    const { pagina, limite, offset } = paginacion(req.query, 15, 60);
    const condiciones = ['1 = 1'];
    const parametros = [];
    if (req.query.atendido !== undefined && textoONull(req.query.atendido) !== null) {
      condiciones.push('atendido = ?');
      parametros.push(req.query.atendido === 'true' || req.query.atendido === '1' ? 1 : 0);
    }
    const where = condiciones.join(' AND ');

    const mensajes = await query(
      `SELECT * FROM mensajes_contacto WHERE ${where} ORDER BY creado_en DESC LIMIT ${limite} OFFSET ${offset}`,
      parametros
    );
    const { total } = await queryOne(`SELECT COUNT(*) AS total FROM mensajes_contacto WHERE ${where}`, parametros);

    return res.json({
      mensajes,
      paginacion: { total: Number(total), pagina, limite, total_paginas: Math.ceil(Number(total) / limite) },
    });
  })
);

/** PUT /api/admin/contacto/:id/atendido */
router.put(
  '/contacto/:id/atendido',
  [
    param('id').isInt({ min: 1 }),
    body('atendido').optional().isBoolean().toBoolean(),
  ],
  validar,
  asyncHandler(async (req, res) => {
    const mensaje = await queryOne('SELECT id FROM mensajes_contacto WHERE id = ? LIMIT 1', [
      Number(req.params.id),
    ]);
    if (!mensaje) throw crearError(404, 'El mensaje no existe.');

    const atendido = req.body.atendido === undefined ? 1 : req.body.atendido ? 1 : 0;
    await execute('UPDATE mensajes_contacto SET atendido = ? WHERE id = ?', [atendido, mensaje.id]);
    return res.json({ mensaje: 'Mensaje actualizado.' });
  })
);

export default router;
