import { env } from '../config/env.js';

async function enviarConResend({ to, subject, html, text }) {
  const respuesta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.mail.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.mail.from,
      to: [to],
      subject,
      html,
      ...(text ? { text } : {}),
    }),
  });

  if (!respuesta.ok) {
    const detalle = await respuesta.text();
    throw new Error(`Resend respondio ${respuesta.status}: ${detalle}`);
  }
  return respuesta.json();
}

/**
 * Envia un correo unicamente cuando existe un proveedor configurado.
 */
export async function enviarCorreo({ to, subject, html, text = '' }) {
  if (!to) return { ok: false, modo: 'sin-destinatario' };

  if (env.mail.provider === 'resend' && env.mail.resendApiKey) {
    try {
      const datos = await enviarConResend({ to, subject, html, text });
      console.log(`[correo] enviado con Resend -> ${to} | ${subject}`);
      return { ok: true, modo: 'resend', id: datos?.id ?? null };
    } catch (error) {
      console.error(`[correo] fallo el envio con Resend -> ${to}:`, error.message);
      return { ok: false, modo: 'resend', error: error.message };
    }
  }

  return { ok: false, modo: 'sin-configurar' };
}

function plantillaBase({ titulo, saludo, bloques, boton, pie }) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#F8F3EA;font-family:Inter,Arial,sans-serif;color:#392A27;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E8C9C1;border-radius:14px;overflow:hidden;">
    <tr><td style="background:#70483D;padding:22px 28px;">
      <span style="font-family:Georgia,serif;font-size:22px;color:#F8F3EA;letter-spacing:1px;">CakeStore</span>
    </td></tr>
    <tr><td style="padding:28px;">
      <h1 style="margin:0 0 14px;font-family:Georgia,serif;font-size:21px;color:#70483D;">${titulo}</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">${saludo}</p>
      ${bloques}
      ${boton ? `<p style="margin:24px 0 0;"><a href="${boton.url}" style="display:inline-block;background:#A66D69;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:14px;">${boton.texto}</a></p>` : ''}
    </td></tr>
    <tr><td style="padding:18px 28px;background:#F8F3EA;border-top:1px solid #E8C9C1;font-size:12px;color:#A66D69;line-height:1.6;">
      ${pie}
    </td></tr>
  </table>
</body></html>`;
}

function lista(items) {
  if (!items || !items.length) return '';
  const filas = items
    .map(
      (item) =>
        `<tr><td style="padding:6px 0;font-size:14px;">${item.nombre} x ${item.cantidad}</td>
         <td style="padding:6px 0;font-size:14px;text-align:right;">$${Number(item.subtotal).toFixed(2)}</td></tr>`
    )
    .join('');
  return `<table role="presentation" width="100%" style="border-top:1px solid #E8C9C1;border-bottom:1px solid #E8C9C1;margin:12px 0;">${filas}</table>`;
}

const PIE =
  'Este mensaje fue generado automaticamente por CakeStore. Si no reconoces esta operacion, ignorala.<br>Datos de demostracion: la plataforma aun no opera con pastelerias reales.';

export const plantillas = {
  bienvenida({ nombre, rol }) {
    return {
      subject: 'Bienvenido a CakeStore',
      html: plantillaBase({
        titulo: 'Cuenta creada',
        saludo: `Hola ${nombre}, tu cuenta de tipo <strong>${rol}</strong> fue creada correctamente.`,
        bloques:
          '<p style="font-size:14px;line-height:1.6;">Ya puedes explorar pastelerias cercanas, consultar productos y administrar tu actividad en la plataforma.</p>',
        pie: PIE,
      }),
    };
  },

  confirmacionPedido({ nombre, folio, pasteleria, items, total, fechaEntrega, tipoEntrega }) {
    const entrega = fechaEntrega
      ? new Date(fechaEntrega).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' })
      : 'por confirmar';
    return {
      subject: `Pedido ${folio} recibido`,
      html: plantillaBase({
        titulo: `Recibimos tu pedido ${folio}`,
        saludo: `Hola ${nombre}, tu pedido en <strong>${pasteleria}</strong> se registro correctamente.`,
        bloques: `${lista(items)}
          <p style="font-size:14px;line-height:1.7;margin:0;">
            <strong>Entrega:</strong> ${tipoEntrega === 'domicilio' ? 'a domicilio' : 'recoger en tienda'}<br>
            <strong>Fecha estimada:</strong> ${entrega}<br>
            <strong>Total:</strong> $${Number(total).toFixed(2)} MXN
          </p>`,
        pie: PIE,
      }),
    };
  },

  cambioEstadoPedido({ nombre, folio, estado }) {
    return {
      subject: `Pedido ${folio}: ${estado}`,
      html: plantillaBase({
        titulo: `Tu pedido ${folio} cambio de estado`,
        saludo: `Hola ${nombre}, el estado de tu pedido ahora es: <strong>${estado}</strong>.`,
        bloques:
          '<p style="font-size:14px;line-height:1.6;">Puedes consultar el detalle completo desde la seccion "Mis pedidos".</p>',
        pie: PIE,
      }),
    };
  },

  confirmacionEncargo({ nombre, folio, titulo, pasteleria, fechaEntrega, total, anticipo, saldo }) {
    const fecha = new Date(fechaEntrega).toLocaleString('es-MX', {
      dateStyle: 'long',
      timeStyle: 'short',
    });
    return {
      subject: `Encargo ${folio} recibido`,
      html: plantillaBase({
        titulo: `Encargo especial ${folio}`,
        saludo: `Hola ${nombre}, recibimos tu solicitud en <strong>${pasteleria}</strong>.`,
        bloques: `<p style="font-size:14px;line-height:1.7;margin:0;">
            <strong>Encargo:</strong> ${titulo}<br>
            <strong>Entrega:</strong> ${fecha}<br>
            <strong>Total:</strong> $${Number(total).toFixed(2)} MXN<br>
            <strong>Anticipo:</strong> $${Number(anticipo).toFixed(2)} MXN<br>
            <strong>Saldo pendiente:</strong> $${Number(saldo).toFixed(2)} MXN
          </p>`,
        pie: PIE,
      }),
    };
  },

  cambioEstadoEncargo({ nombre, folio, titulo, estado }) {
    return {
      subject: `Encargo ${folio}: ${estado}`,
      html: plantillaBase({
        titulo: `Tu encargo ${folio} cambio de estado`,
        saludo: `Hola ${nombre}, el encargo <strong>${titulo}</strong> ahora esta en estado: <strong>${estado}</strong>.`,
        bloques:
          '<p style="font-size:14px;line-height:1.6;">Te avisaremos cuando este listo. Revisa tu agenda en la plataforma.</p>',
        pie: PIE,
      }),
    };
  },

  recordatorioEntrega({ nombre, folio, titulo, pasteleria, fechaEntrega, esEncargo }) {
    const fecha = new Date(fechaEntrega).toLocaleString('es-MX', {
      dateStyle: 'long',
      timeStyle: 'short',
    });
    return {
      subject: `Recordatorio: ${esEncargo ? 'encargo' : 'pedido'} ${folio} para el ${new Date(
        fechaEntrega
      ).toLocaleDateString('es-MX')}`,
      html: plantillaBase({
        titulo: 'Recordatorio de entrega',
        saludo: `Hola ${nombre}, te recordamos que tu ${
          esEncargo ? 'encargo especial' : 'pedido'
        } <strong>${titulo}</strong> con <strong>${pasteleria}</strong> tiene entrega programada para el <strong>${fecha}</strong>.`,
        bloques:
          '<p style="font-size:14px;line-height:1.6;">Si necesitas hacer algun cambio, contacta directamente a la pasteleria desde la plataforma.</p>',
        pie: PIE,
      }),
    };
  },

  nuevoPedidoVendedor({ nombre, folio, items, total, cliente }) {
    return {
      subject: `Nuevo pedido ${folio} en tu pasteleria`,
      html: plantillaBase({
        titulo: `Nuevo pedido ${folio}`,
        saludo: `Hola ${nombre}, recibiste un nuevo pedido de <strong>${cliente}</strong>.`,
        bloques: `${lista(items)}
          <p style="font-size:14px;line-height:1.6;margin:0;"><strong>Total:</strong> $${Number(total).toFixed(
            2
          )} MXN</p>`,
        pie: PIE,
      }),
    };
  },

  nuevoEncargoVendedor({ nombre, folio, titulo, cliente, fechaEntrega }) {
    return {
      subject: `Nuevo encargo ${folio} en tu pasteleria`,
      html: plantillaBase({
        titulo: `Nuevo encargo ${folio}`,
        saludo: `Hola ${nombre}, <strong>${cliente}</strong> solicito un encargo especial.`,
        bloques: `<p style="font-size:14px;line-height:1.7;margin:0;">
            <strong>Encargo:</strong> ${titulo}<br>
            <strong>Entrega solicitada:</strong> ${new Date(fechaEntrega).toLocaleString('es-MX', {
              dateStyle: 'long',
              timeStyle: 'short',
            })}
          </p>`,
        pie: PIE,
      }),
    };
  },
};
