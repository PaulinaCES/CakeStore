import { calcularDisponibilidad, horaCorta } from './helpers.js';

function esImagenCargada(url) {
  return typeof url === 'string' && url.startsWith('/uploads/');
}

function ubicacionExactaDisponible(pasteleria) {
  const esDemo =
    String(pasteleria.nombre || '').startsWith('[DEMO]') ||
    String(pasteleria.pasteleria || '').startsWith('[DEMO]') ||
    String(pasteleria.email || '').endsWith('.demo');
  return !esDemo && Number.isFinite(Number(pasteleria.lat ?? pasteleria.pasteleria_lat)) &&
    Number.isFinite(Number(pasteleria.lng ?? pasteleria.pasteleria_lng)) &&
    pasteleria.lat !== null && pasteleria.pasteleria_lat !== null &&
    pasteleria.lng !== null && pasteleria.pasteleria_lng !== null;
}

/** Quita el hash de la contrasena antes de enviar un usuario al cliente. */
export function usuarioPublico(usuario) {
  if (!usuario) return null;
  const { password_hash, ...resto } = usuario;
  return resto;
}

/** Producto listo para el frontend: incluye precio final y disponibilidad. */
export function productoPublico(producto) {
  if (!producto) return null;
  const existencias = Number(producto.existencias ?? 0);
  const minimo = Number(producto.minimo_alerta ?? 0);
  const precio = Number(producto.precio);
  const oferta = producto.precio_oferta === null || producto.precio_oferta === undefined
    ? null
    : Number(producto.precio_oferta);

  return {
    id: producto.id,
    nombre: producto.nombre,
    slug: producto.slug,
    descripcion: producto.descripcion,
    categoria_id: producto.categoria_id,
    categoria: producto.categoria ?? null,
    categoria_slug: producto.categoria_slug ?? null,
    precio,
    precio_oferta: oferta,
    precio_final: oferta ?? precio,
    tamano: producto.tamano,
    porciones: producto.porciones,
    imagen_url: esImagenCargada(producto.imagen_url) ? producto.imagen_url : null,
    estado: producto.estado,
    es_destacado: Number(producto.es_destacado) === 1,
    disponible_hoy: Number(producto.disponible_hoy) === 1,
    tiempo_preparacion_min: producto.tiempo_preparacion_min ?? null,
    existencias: producto.estado === 'publicado' ? existencias : 0,
    minimo_alerta: minimo,
    disponibilidad: calcularDisponibilidad(producto.estado, existencias, minimo),
    pasteleria: producto.pasteleria_id
      ? {
          id: producto.pasteleria_id,
          nombre: producto.pasteleria,
          slug: producto.pasteleria_slug,
          tipo: producto.pasteleria_tipo,
          municipio: producto.municipio ?? null,
          estado_geo: producto.estado_geo ?? null,
          colonia: producto.colonia ?? null,
          ubicacion_exacta: ubicacionExactaDisponible(producto),
          lat: ubicacionExactaDisponible(producto) ? producto.pasteleria_lat ?? producto.lat ?? null : null,
          lng: ubicacionExactaDisponible(producto) ? producto.pasteleria_lng ?? producto.lng ?? null : null,
          calificacion_promedio: Number(producto.calificacion_promedio ?? 0),
        }
      : null,
    vendidos: producto.vendidos !== undefined ? Number(producto.vendidos) : undefined,
    ingredientes: producto.ingredientes ?? undefined,
    alergenos: producto.alergenos ?? undefined,
  };
}

/** Horario de una pasteleria listo para mostrar. */
export function horarioPublico(horario) {
  return {
    dia_semana: Number(horario.dia_semana),
    abre: horaCorta(horario.abre),
    cierra: horaCorta(horario.cierra),
    cerrado: Number(horario.cerrado) === 1,
  };
}

/** Pasteleria lista para el frontend. */
export function pasteleriaPublica(pasteleria, extras = {}) {
  if (!pasteleria) return null;
  const ubicacionExacta = ubicacionExactaDisponible(pasteleria);
  return {
    id: pasteleria.id,
    nombre: pasteleria.nombre,
    slug: pasteleria.slug,
    descripcion: pasteleria.descripcion,
    tipo: pasteleria.tipo,
    estado: pasteleria.estado ?? pasteleria.estado_publicacion ?? 'aprobada',
    telefono: pasteleria.telefono,
    whatsapp: pasteleria.whatsapp,
    email: pasteleria.email,
    sitio_web: pasteleria.sitio_web,
    direccion: {
      calle: ubicacionExacta ? pasteleria.calle : null,
      numero: ubicacionExacta ? pasteleria.numero : null,
      colonia: pasteleria.colonia,
      municipio: pasteleria.municipio,
      estado_geo: pasteleria.estado_geo,
      codigo_postal: ubicacionExacta ? pasteleria.codigo_postal : null,
      pais: pasteleria.pais,
    },
    ubicacion_exacta: ubicacionExacta,
    lat: ubicacionExacta ? Number(pasteleria.lat) : null,
    lng: ubicacionExacta ? Number(pasteleria.lng) : null,
    logo_url: esImagenCargada(pasteleria.logo_url) ? pasteleria.logo_url : null,
    portada_url: esImagenCargada(pasteleria.portada_url) ? pasteleria.portada_url : null,
    calificacion_promedio: Number(pasteleria.calificacion_promedio ?? 0),
    total_resenas: Number(pasteleria.total_resenas ?? 0),
    tiempo_preparacion_min: Number(pasteleria.tiempo_preparacion_min ?? 0),
    envio_base: Number(pasteleria.envio_base ?? 0),
    acepta_encargos: Number(pasteleria.acepta_encargos) === 1,
    creado_en: pasteleria.creado_en,
    ...extras,
  };
}
