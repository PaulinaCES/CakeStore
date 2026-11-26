import { execute, query } from '../config/db.js';
import { enviarCorreo } from './mailer.js';

/** Inserta una notificacion en la base de datos. */
export async function crearNotificacion({
  usuarioId,
  tipo,
  titulo,
  mensaje = null,
  canal = 'app',
  pedidoId = null,
  encargoId = null,
  programadaPara = null,
}) {
  const resultado = await execute(
    `INSERT INTO notificaciones
       (usuario_id, tipo, titulo, mensaje, canal, pedido_id, encargo_id, programada_para)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [usuarioId, tipo, titulo, mensaje, canal, pedidoId, encargoId, programadaPara]
  );
  return resultado.insertId;
}

/** Notificacion dentro de la aplicacion (campana del usuario). */
export async function notificarEnApp(opciones) {
  return crearNotificacion({ ...opciones, canal: 'app' });
}

/**
 * Encola un correo. Si no se indica fecha de programacion se envia de
 * inmediato; si se indica, el programador del backend lo enviara cuando
 * llegue el momento (los recordatorios nunca se programan desde el navegador).
 */
export async function encolarCorreo({
  usuarioId,
  email,
  tipo,
  plantilla,
  pedidoId = null,
  encargoId = null,
  programadaPara = null,
}) {
  const id = await crearNotificacion({
    usuarioId,
    tipo,
    titulo: plantilla.subject,
    mensaje: plantilla.html ?? null,
    canal: 'email',
    pedidoId,
    encargoId,
    programadaPara,
  });

  if (!programadaPara) {
    const resultado = await enviarCorreo({ to: email, subject: plantilla.subject, html: plantilla.html });
    if (resultado.ok) {
      await execute('UPDATE notificaciones SET enviada_en = NOW() WHERE id = ?', [id]);
    }
  }
  return id;
}

/** Devuelve los correos programados que ya deben enviarse. */
export async function correosPendientes(limite = 50) {
  return query(
    `SELECT n.id, n.titulo, n.tipo, n.mensaje AS html, n.pedido_id, n.encargo_id, u.email, u.nombre
       FROM notificaciones n
       JOIN usuarios u ON u.id = n.usuario_id
      WHERE n.canal = 'email'
        AND n.enviada_en IS NULL
        AND n.programada_para IS NOT NULL
        AND n.programada_para <= NOW()
        AND u.estado = 'activo'
        AND u.acepta_correos = 1
      ORDER BY n.programada_para ASC
      LIMIT ${Number(limite)}`
  );
}

export async function marcarCorreoEnviado(id) {
  await execute('UPDATE notificaciones SET enviada_en = NOW() WHERE id = ?', [id]);
}
