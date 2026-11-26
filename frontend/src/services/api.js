/**
 * Cliente HTTP de CakeStore.
 *
 * - En desarrollo sin URL configurada, las peticiones relativas pasan por el
 *   proxy de Vite; en despliegues usan VITE_API_URL.
 * - Nunca se exponen credenciales de la base de datos en el navegador.
 * - El token JWT se guarda en localStorage y se adjunta como Bearer.
 * - Si el servidor responde 401, se limpia la sesion y se avisa a la app.
 */

const CLAVE_TOKEN = 'cake_store_token';
const CLAVE_USUARIO = 'cake_store_usuario';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const BASE = import.meta.env.DEV && !import.meta.env.VITE_API_URL ? '' : API_URL.replace(/\/$/, '');
export const API_BASE_URL = BASE;

export function obtenerToken() {
  return localStorage.getItem(CLAVE_TOKEN);
}

export function guardarSesion(token, usuario) {
  if (token) localStorage.setItem(CLAVE_TOKEN, token);
  if (usuario) localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

export function leerUsuarioGuardado() {
  try {
    const crudo = localStorage.getItem(CLAVE_USUARIO);
    return crudo ? JSON.parse(crudo) : null;
  } catch {
    return null;
  }
}

export function limpiarSesion() {
  localStorage.removeItem(CLAVE_TOKEN);
  localStorage.removeItem(CLAVE_USUARIO);
}

/** Error con informacion util para mostrar en la interfaz. */
export class ApiError extends Error {
  constructor(mensaje, status, codigo, detalles) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

async function interpretarRespuesta(respuesta) {
  const tipo = respuesta.headers.get('content-type') || '';
  const esJson = tipo.includes('application/json');
  const cuerpo = esJson ? await respuesta.json().catch(() => null) : await respuesta.text();

  if (!respuesta.ok) {
    const mensaje =
      (cuerpo && (cuerpo.error || cuerpo.mensaje)) ||
      `Error ${respuesta.status} al comunicarse con el servidor.`;
    const detalles = cuerpo && cuerpo.detalles ? cuerpo.detalles : undefined;
    const error = new ApiError(mensaje, respuesta.status, cuerpo?.codigo, detalles);

    if (respuesta.status === 401) {
      limpiarSesion();
      window.dispatchEvent(new CustomEvent('cake-store:sesion-expirada'));
    }
    throw error;
  }

  return cuerpo;
}

/**
 * Peticion generica.
 * @param {string} ruta ruta relativa, por ejemplo '/api/pastelerias'
 * @param {object} opciones { metodo, cuerpo, params, auth, signal }
 */
export async function peticion(ruta, opciones = {}) {
  const { metodo = 'GET', cuerpo, params, auth = true, signal, esFormData = false } = opciones;

  let url = `${BASE}${ruta}`;
  if (params && Object.keys(params).length > 0) {
    const limpios = new URLSearchParams();
    Object.entries(params).forEach(([clave, valor]) => {
      if (valor === undefined || valor === null || valor === '') return;
      limpios.append(clave, valor);
    });
    const cadena = limpios.toString();
    if (cadena) url += `${url.includes('?') ? '&' : '?'}${cadena}`;
  }

  const cabeceras = {};
  if (!esFormData && cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
  if (auth) {
    const token = obtenerToken();
    if (token) cabeceras.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(url, {
    method: metodo,
    headers: cabeceras,
    body: esFormData ? cuerpo : cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    signal,
  });

  return interpretarRespuesta(respuesta);
}

export const api = {
  get: (ruta, opciones) => peticion(ruta, { ...opciones, metodo: 'GET' }),
  post: (ruta, cuerpo, opciones) => peticion(ruta, { ...opciones, metodo: 'POST', cuerpo }),
  put: (ruta, cuerpo, opciones) => peticion(ruta, { ...opciones, metodo: 'PUT', cuerpo }),
  patch: (ruta, cuerpo, opciones) => peticion(ruta, { ...opciones, metodo: 'PATCH', cuerpo }),
  del: (ruta, opciones) => peticion(ruta, { ...opciones, metodo: 'DELETE' }),
  subir: (ruta, formData, opciones) =>
    peticion(ruta, { ...opciones, metodo: 'POST', cuerpo: formData, esFormData: true }),
};

export { CLAVE_TOKEN, CLAVE_USUARIO };
