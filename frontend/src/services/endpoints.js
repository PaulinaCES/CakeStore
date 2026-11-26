import { api } from './api.js';

/**
 * Catalogo centralizado de llamadas a la API de CakeStore.
 * Cada funcion corresponde a un endpoint real del backend.
 */

/* ----------------------------- Salud ----------------------------- */
export const saludApi = {
  estado: () => api.get('/api/salud', { auth: false }),
};

/* --------------------------- Autenticacion ------------------------ */
export const authApi = {
  login: (datos) => api.post('/api/auth/login', datos, { auth: false }),
  registro: (datos) => api.post('/api/auth/registro', datos, { auth: false }),
  perfil: () => api.get('/api/auth/perfil'),
  logout: () => api.post('/api/auth/logout', {}),
};

/* ----------------------------- Usuarios --------------------------- */
export const usuariosApi = {
  actualizarPerfil: (datos) => api.put('/api/usuarios/perfil', datos),
  cambiarPassword: (datos) => api.put('/api/usuarios/password', datos),
  guardarUbicacion: (lat, lng) => api.put('/api/usuarios/ubicacion', { lat, lng }),
  misResenas: () => api.get('/api/usuarios/mis-resenas'),
  pedidosPorCalificar: () => api.get('/api/usuarios/pedidos-por-calificar'),
};

/* --------------------------- Notificaciones ----------------------- */
export const notificacionesApi = {
  listar: (params) => api.get('/api/notificaciones', { params }),
  noLeidas: () => api.get('/api/notificaciones/no-leidas'),
  leerTodas: () => api.put('/api/notificaciones/leer-todas'),
  marcarLeida: (id, leida = true) => api.put(`/api/notificaciones/${id}/leida`, { leida }),
  eliminar: (id) => api.del(`/api/notificaciones/${id}`),
};

/* ------------------------------ Catalogo -------------------------- */
export const catalogoApi = {
  categorias: () => api.get('/api/categorias', { auth: false }),
  alergenos: () => api.get('/api/alergenos', { auth: false }),
  ingredientes: () => api.get('/api/ingredientes', { auth: false }),
};

/* -------------------------------- Geo ----------------------------- */
export const geoApi = {
  geocodificar: (q) => api.get('/api/geo/geocode', { params: { q }, auth: false }),
  reversa: (lat, lng) => api.get('/api/geo/reverse', { params: { lat, lng }, auth: false }),
  localidades: () => api.get('/api/geo/localidades', { auth: false }),
};

/* ---------------------------- Pastelerias ------------------------- */
export const pasteleriasApi = {
  listar: (params) => api.get('/api/pastelerias', { params, auth: false }),
  cercanas: (params) => api.get('/api/pastelerias/cercanas', { params, auth: false }),
  destacadas: () => api.get('/api/pastelerias/destacadas', { auth: false }),
  comparar: (ids, params) =>
    api.get('/api/pastelerias/comparar', {
      params: { ids: Array.isArray(ids) ? ids.join(',') : ids, ...params },
      auth: false,
    }),
  detalle: (idOrSlug, params) => api.get(`/api/pastelerias/${idOrSlug}`, { params, auth: false }),
};

/* ------------------------------ Productos ------------------------- */
export const productosApi = {
  listar: (params) => api.get('/api/productos', { params, auth: false }),
  populares: (limite = 8) => api.get('/api/productos/populares', { params: { limite }, auth: false }),
  disponiblesHoy: (limite = 8) =>
    api.get('/api/productos/disponibles-hoy', { params: { limite }, auth: false }),
  detalle: (id) => api.get(`/api/productos/${id}`, { auth: false }),
};

/* ------------------------------- Pedidos -------------------------- */
export const pedidosApi = {
  crear: (datos) => api.post('/api/pedidos', datos),
  mios: () => api.get('/api/pedidos/mios'),
  detalle: (id) => api.get(`/api/pedidos/${id}`),
  cancelar: (id, motivo) => api.post(`/api/pedidos/${id}/cancelar`, { motivo }),
};

/* ------------------------------ Encargos -------------------------- */
export const encargosApi = {
  crear: (datos) => api.post('/api/encargos', datos),
  mios: () => api.get('/api/encargos/mios'),
  detalle: (id) => api.get(`/api/encargos/${id}`),
};

/* ------------------------------- Resenas -------------------------- */
export const resenasApi = {
  listar: (params) => api.get('/api/resenas', { params, auth: false }),
  crear: (datos) => api.post('/api/resenas', datos),
};

/* ------------------------------ Contacto -------------------------- */
export const contactoApi = {
  enviar: (datos) => api.post('/api/contacto', datos, { auth: false }),
};

/* --------------------------- Panel vendedor ----------------------- */
export const vendedorApi = {
  resumen: () => api.get('/api/vendedor/resumen'),
  crearPasteleria: (datos) => api.post('/api/vendedor/pasteleria', datos),
  miPasteleria: () => api.get('/api/vendedor/pasteleria'),
  actualizarPasteleria: (datos) => api.put('/api/vendedor/pasteleria', datos),
  guardarHorarios: (horarios) => api.put('/api/vendedor/horarios', { horarios }),

  productos: () => api.get('/api/vendedor/productos'),
  producto: (id) => api.get(`/api/vendedor/productos/${id}`),
  crearProducto: (datos) => api.post('/api/vendedor/productos', datos),
  actualizarProducto: (id, datos) => api.put(`/api/vendedor/productos/${id}`, datos),
  eliminarProducto: (id) => api.del(`/api/vendedor/productos/${id}`),
  actualizarInventario: (id, datos) => api.put(`/api/vendedor/productos/${id}/inventario`, datos),
  subirImagen: (archivo) => {
    const formData = new FormData();
    formData.append('imagen', archivo);
    return api.subir('/api/vendedor/imagen', formData);
  },

  pedidos: (params) => api.get('/api/vendedor/pedidos', { params }),
  cambiarEstadoPedido: (id, estado, nota_vendedor) =>
    api.put(`/api/vendedor/pedidos/${id}/estado`, { estado, nota_vendedor }),

  clientes: () => api.get('/api/vendedor/clientes'),

  encargos: (params) => api.get('/api/vendedor/encargos', { params }),
  crearEncargo: (datos) => api.post('/api/vendedor/encargos', datos),
  actualizarEncargo: (id, datos) => api.put(`/api/vendedor/encargos/${id}`, datos),

  resenas: () => api.get('/api/vendedor/resenas'),
  calificarCliente: (datos) => api.post('/api/vendedor/resenas', datos),
  responderResena: (id, respuesta) => api.post(`/api/vendedor/resenas/${id}/responder`, { respuesta }),
};

/* ----------------------------- Panel admin ------------------------ */
export const adminApi = {
  resumen: () => api.get('/api/admin/resumen'),
  estadisticas: () => api.get('/api/admin/estadisticas'),

  usuarios: (params) => api.get('/api/admin/usuarios', { params }),
  usuario: (id) => api.get(`/api/admin/usuarios/${id}`),
  cambiarEstadoUsuario: (id, estado) => api.put(`/api/admin/usuarios/${id}/estado`, { estado }),
  cambiarRolUsuario: (id, rol) => api.put(`/api/admin/usuarios/${id}/rol`, { rol }),
  eliminarUsuario: (id) => api.del(`/api/admin/usuarios/${id}`),

  pastelerias: (params) => api.get('/api/admin/pastelerias', { params }),
  pasteleria: (id) => api.get(`/api/admin/pastelerias/${id}`),
  actualizarPasteleria: (id, datos) => api.put(`/api/admin/pastelerias/${id}`, datos),
  aprobarPasteleria: (id) => api.put(`/api/admin/pastelerias/${id}/aprobar`, {}),
  rechazarPasteleria: (id, motivo) => api.put(`/api/admin/pastelerias/${id}/rechazar`, { motivo }),
  cambiarEstadoPasteleria: (id, estado) => api.put(`/api/admin/pastelerias/${id}/estado`, { estado }),
  eliminarPasteleria: (id) => api.del(`/api/admin/pastelerias/${id}`),

  resenas: (params) => api.get('/api/admin/resenas', { params }),
  moderarResena: (id, estado) => api.put(`/api/admin/resenas/${id}/estado`, { estado }),
  eliminarResena: (id) => api.del(`/api/admin/resenas/${id}`),

  pedidos: (params) => api.get('/api/admin/pedidos', { params }),
  encargos: (params) => api.get('/api/admin/encargos', { params }),

  contacto: (params) => api.get('/api/admin/contacto', { params }),
  marcarContacto: (id, atendido = true) => api.put(`/api/admin/contacto/${id}/atendido`, { atendido }),
};
