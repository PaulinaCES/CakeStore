/** Utilidades compartidas por las rutas del backend. */

/** Convierte un texto en un slug seguro para URL. */
export function slugify(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}

/** Cadena aleatoria corta (para nombres de archivo y folios). */
export function randomCode(longitud = 6) {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let salida = '';
  for (let i = 0; i < longitud; i += 1) {
    salida += alfabeto[Math.floor(Math.random() * alfabeto.length)];
  }
  return salida;
}

/** Folio legible, por ejemplo CS-2026-8F3K1A. */
export function generateFolio(prefijo = 'CS') {
  return `${prefijo}-${new Date().getFullYear()}-${randomCode(6)}`;
}

/** Distancia aproximada en kilometros entre dos coordenadas (formula de Haversine). */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const a1 = Number(lat1);
  const o1 = Number(lng1);
  const a2 = Number(lat2);
  const o2 = Number(lng2);
  if ([a1, o1, a2, o2].some((valor) => Number.isNaN(valor))) return null;
  const R = 6371;
  const dLat = ((a2 - a1) * Math.PI) / 180;
  const dLng = ((o2 - o1) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a1 * Math.PI) / 180) * Math.cos((a2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.asin(Math.sqrt(h))).toFixed(2));
}

/**
 * Estado de disponibilidad que se muestra al cliente, calculado a partir
 * del inventario (nunca se inventa en el frontend).
 */
export function calcularDisponibilidad(estadoPublicacion, existencias, minimoAlerta) {
  if (estadoPublicacion !== 'publicado') return 'no_disponible';
  const stock = Number(existencias ?? 0);
  const minimo = Number(minimoAlerta ?? 0);
  if (stock <= 0) return 'agotado';
  if (stock <= minimo) return 'ultimas_piezas';
  return 'disponible';
}

/** Normaliza los parametros de paginacion recibidos en la URL. */
export function paginacion(queryParams, limitePorDefecto = 12, limiteMaximo = 60) {
  const pagina = Math.max(1, Number.parseInt(queryParams.pagina, 10) || 1);
  const limiteRaw = Number.parseInt(queryParams.limite, 10) || limitePorDefecto;
  const limite = Math.min(Math.max(1, limiteRaw), limiteMaximo);
  return { pagina, limite, offset: (pagina - 1) * limite };
}

/** Devuelve un ORDER BY de una lista blanca (evita inyeccion por ordenamiento). */
export function ordenamientoSeguro(mapa, solicitado, predeterminado) {
  if (solicitado && Object.prototype.hasOwnProperty.call(mapa, solicitado)) {
    return mapa[solicitado];
  }
  return mapa[predeterminado];
}

export function toInt(value, fallback = null) {
  const numero = Number.parseInt(value, 10);
  return Number.isNaN(numero) ? fallback : numero;
}

export function toFloat(value, fallback = null) {
  const numero = Number.parseFloat(value);
  return Number.isNaN(numero) ? fallback : numero;
}

export function textoONull(value) {
  if (value === undefined || value === null) return null;
  const texto = String(value).trim();
  return texto === '' ? null : texto;
}

/** Escapa los comodines de LIKE para que la busqueda sea literal. */
export function escaparLike(texto) {
  return String(texto ?? '').replace(/[\\%_]/g, '\\$&');
}

/** Patron LIKE seguro para busquedas parciales. */
export function patronLike(texto) {
  return `%${escaparLike(texto)}%`;
}

/** Quita acentos y pasa a minusculas para comparaciones simples. */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Etiquetas legibles para los estados del flujo de pedidos y encargos. */
export const ETIQUETAS_ESTADO = {
  pendiente: 'Pendiente',
  recibido: 'Recibido',
  confirmado: 'Confirmado',
  en_preparacion: 'En preparacion',
  listo: 'Listo para recoger',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

/** Devuelve true si la pasteleria esta abierta segun sus horarios. */
export function estaAbierto(horarios, fecha = new Date()) {
  if (!Array.isArray(horarios) || horarios.length === 0) return null;
  const dia = fecha.getDay();
  const hoy = horarios.find((h) => Number(h.dia_semana) === dia);
  if (!hoy || Number(hoy.cerrado) === 1 || !hoy.abre || !hoy.cierra) return false;
  const minutosAhora = fecha.getHours() * 60 + fecha.getMinutes();
  const [hA, mA] = String(hoy.abre).split(':').map(Number);
  const [hC, mC] = String(hoy.cierra).split(':').map(Number);
  const abre = hA * 60 + mA;
  const cierra = hC * 60 + mC;
  if (cierra <= abre) return minutosAhora >= abre || minutosAhora < cierra; // horario nocturno
  return minutosAhora >= abre && minutosAhora < cierra;
}

/** Convierte "HH:MM" o "HH:MM:SS" en "HH:MM". */
export function horaCorta(hora) {
  if (!hora) return null;
  return String(hora).slice(0, 5);
}
