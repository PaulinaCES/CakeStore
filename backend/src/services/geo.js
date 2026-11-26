import { env } from '../config/env.js';

/**
 * Cliente minimo para Nominatim (OpenStreetMap).
 * Respeta la politica de uso: una peticion por segundo como maximo,
 * identificacion por User-Agent y cache en memoria de 10 minutos.
 */
const cache = new Map();
const CACHE_MS = 10 * 60 * 1000;
const INTERVALO_MINIMO_MS = 1100;
let ultimaPeticion = 0;
let colaSolicitudes = Promise.resolve();

async function esperarTurno() {
  let liberarTurno;
  const turno = new Promise((resolve) => { liberarTurno = resolve; });
  const turnoAnterior = colaSolicitudes;
  colaSolicitudes = turnoAnterior.then(() => turno);
  await turnoAnterior;

  try {
    const espera = INTERVALO_MINIMO_MS - (Date.now() - ultimaPeticion);
    if (espera > 0) {
      await new Promise((resolve) => setTimeout(resolve, espera));
    }
    ultimaPeticion = Date.now();
  } finally {
    liberarTurno();
  }
}

function leerCache(clave) {
  const entrada = cache.get(clave);
  if (!entrada) return null;
  if (Date.now() - entrada.guardadoEn > CACHE_MS) {
    cache.delete(clave);
    return null;
  }
  return entrada.valor;
}

function guardarCache(clave, valor) {
  cache.set(clave, { valor, guardadoEn: Date.now() });
  if (cache.size > 300) {
    const primeraClave = cache.keys().next().value;
    cache.delete(primeraClave);
  }
}

async function pedirNominatim(ruta, parametros) {
  const url = new URL(`${env.nominatim.url}${ruta}`);
  Object.entries(parametros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      url.searchParams.set(clave, String(valor));
    }
  });

  await esperarTurno();

  const respuesta = await fetch(url, {
    headers: {
      'User-Agent': env.nominatim.userAgent,
      Accept: 'application/json',
      'Accept-Language': 'es',
    },
  });

  if (!respuesta.ok) {
    throw new Error(`Nominatim respondio ${respuesta.status}`);
  }
  return respuesta.json();
}

/** Busca coordenadas y direccion a partir de un texto (ciudad, colonia, CP). */
export async function geocodificar(texto) {
  const consulta = String(texto).trim();
  if (!consulta) return [];
  const clave = `geo:${consulta.toLowerCase()}`;
  const cacheado = leerCache(clave);
  if (cacheado) return cacheado;

  const datos = await pedirNominatim('/search', {
    q: consulta,
    format: 'jsonv2',
    addressdetails: 1,
    limit: 5,
    countrycodes: 'mx',
  });

  const resultados = datos.map((item) => ({
    etiqueta: item.display_name,
    lat: Number(item.lat),
    lng: Number(item.lon),
    tipo: item.type,
    ciudad: item.address?.city || item.address?.town || item.address?.municipality || null,
    estado: item.address?.state || null,
    pais: item.address?.country || null,
  }));

  guardarCache(clave, resultados);
  return resultados;
}

/** Obtiene la direccion aproximada a partir de coordenadas. */
export async function geocodificarInverso(lat, lng) {
  const clave = `rev:${Number(lat).toFixed(4)},${Number(lng).toFixed(4)}`;
  const cacheado = leerCache(clave);
  if (cacheado) return cacheado;

  const datos = await pedirNominatim('/reverse', {
    lat,
    lon: lng,
    format: 'jsonv2',
    addressdetails: 1,
  });

  const resultado = datos?.display_name
    ? {
        etiqueta: datos.display_name,
        lat: Number(datos.lat),
        lng: Number(datos.lon),
        ciudad:
          datos.address?.city || datos.address?.town || datos.address?.municipality || null,
        estado: datos.address?.state || null,
        pais: datos.address?.country || null,
      }
    : null;

  guardarCache(clave, resultado);
  return resultado;
}
