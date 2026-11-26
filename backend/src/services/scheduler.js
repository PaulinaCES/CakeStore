import cron from 'node-cron';
import { env } from '../config/env.js';
import { enviarCorreo } from './mailer.js';
import { correosPendientes, marcarCorreoEnviado } from './notifications.js';

let tarea = null;

/**
 * Envia los correos programados cuya fecha ya llego. Los recordatorios se
 * programan desde el backend (al crear el pedido o encargo) y se procesan
 * aqui: el navegador nunca programa envios.
 */
export async function procesarColaDeCorreos() {
  const pendientes = await correosPendientes();
  let enviados = 0;

  for (const correo of pendientes) {
    const resultado = await enviarCorreo({
      to: correo.email,
      subject: correo.titulo,
      html: correo.html || `<p>${correo.titulo}</p>`,
    });
    if (resultado.ok) {
      await marcarCorreoEnviado(correo.id);
      enviados += 1;
    }
  }

  if (enviados > 0) {
    console.log(`[correos] ${enviados} correo(s) programado(s) enviado(s).`);
  }
  return enviados;
}

/** Arranca el programador de recordatorios. */
export function iniciarProgramador() {
  if (!cron.validate(env.reminderCron)) {
    console.warn(`[correos] Expresion cron invalida: "${env.reminderCron}". No se programaran recordatorios.`);
    return null;
  }

  tarea = cron.schedule(env.reminderCron, () => {
    procesarColaDeCorreos().catch((error) =>
      console.error('[correos] Error al procesar la cola de correos:', error.message)
    );
  });

  // Revisa tambien al iniciar, por si quedaron correos pendientes.
  setTimeout(() => {
    procesarColaDeCorreos().catch(() => {});
  }, 4000);

  console.log(`[correos] Programador activo con la expresion "${env.reminderCron}".`);
  return tarea;
}

export function detenerProgramador() {
  if (tarea) {
    tarea.stop();
    tarea = null;
  }
}
