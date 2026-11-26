/** Utilidades de formato (moneda, fechas, distancias y etiquetas). */

export function precio(valor) {
  const numero = Number(valor ?? 0);
  return numero.toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
  });
}

export function numero(valor) {
  return Number(valor ?? 0).toLocaleString('es-MX');
}

export function fecha(cadena, conHora = false) {
  if (!cadena) return 'â€”';
  const valor = new Date(cadena);
  if (Number.isNaN(valor.getTime())) return 'â€”';
  const opciones = { day: '2-digit', month: 'short', year: 'numeric' };
  if (conHora) {
    opciones.hour = '2-digit';
    opciones.minute = '2-digit';
  }
  return valor.toLocaleDateString('es-MX', opciones);
}

export function fechaHoraLocal(cadena) {
  return fecha(cadena, true);
}

/** Convierte una fecha ISO en el formato requerido por <input type="datetime-local">. */
export function paraInputFecha(cadena) {
  if (!cadena) return '';
  const valor = new Date(cadena);
  if (Number.isNaN(valor.getTime())) return '';
  const desplazamiento = valor.getTimezoneOffset() * 60000;
  return new Date(valor.getTime() - desplazamiento).toISOString().slice(0, 16);
}

export function distancia(km) {
  if (km === null || km === undefined) return null;
  const valor = Number(km);
  if (valor < 1) return `${Math.round(valor * 1000)} m`;
  return `${valor.toFixed(1)} km`;
}

export function iniciales(nombre = '') {
  return nombre
    .replace(/\[DEMO\]/gi, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('');
}

export function porcentajeOferta(precioNormal, precioOferta) {
  if (!precioOferta || !precioNormal || Number(precioOferta) >= Number(precioNormal)) return null;
  return Math.round((1 - Number(precioOferta) / Number(precioNormal)) * 100);
}

/** Etiqueta legible por estado de pedido/encargo. */
const ETIQUETAS_ESTADO = {
  pendiente: 'Pendiente',
  recibido: 'Recibido',
  confirmado: 'Confirmado',
  en_preparacion: 'En preparacion',
  listo: 'Listo para recoger',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  publicado: 'Publicado',
  borrador: 'Borrador',
  pausado: 'Pausado',
  aprobada: 'Aprobada',
  aprobado: 'Aprobado',
  pendiente_aprobacion: 'Pendiente de aprobacion',
  rechazada: 'Rechazada',
  suspendida: 'Suspendida',
  activo: 'Activo',
  suspendido: 'Suspendido',
};

export function etiquetaEstado(estado) {
  return ETIQUETAS_ESTADO[estado] || estado || 'â€”';
}

/** Estilo de insignia segun el estado. */
export function tonoEstado(estado) {
  switch (estado) {
    case 'entregado':
    case 'aprobada':
    case 'aprobado':
    case 'publicado':
    case 'activo':
      return 'exito';
    case 'cancelado':
    case 'rechazada':
    case 'suspendida':
    case 'suspendido':
      return 'peligro';
    case 'pendiente':
    case 'recibido':
    case 'pendiente_aprobacion':
    case 'ultimas_piezas':
    case 'borrador':
      return 'alerta';
    case 'confirmado':
    case 'en_preparacion':
    case 'listo':
    case 'pausado':
      return 'info';
    default:
      return '';
  }
}

/** Disponibilidad de producto: disponible | ultimas_piezas | agotado | no_disponible */
export function disponibilidad(producto) {
  const clave = producto?.disponibilidad;
  if (clave === 'ultimas_piezas')
    return { texto: 'Ultimas piezas', tono: 'alerta', mostrar: true };
  if (clave === 'agotado') return { texto: 'Agotado', tono: 'peligro', mostrar: true };
  if (clave === 'disponible') return { texto: 'Disponible', tono: 'exito', mostrar: true };
  return { texto: 'No disponible', tono: '', mostrar: true };
}

export const DIAS_SEMANA = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miercoles',
  'Jueves',
  'Viernes',
  'Sabado',
];

export function direccionCompleta(direccion) {
  if (!direccion) return '';
  return [
    [direccion.calle, direccion.numero].filter(Boolean).join(' '),
    direccion.colonia,
    direccion.municipio,
    direccion.estado_geo,
    direccion.codigo_postal,
  ]
    .filter(Boolean)
    .join(', ');
}
