# CakeStore - contexto del frontend

## Tecnologias y entrada

- React 18 con JavaScript y JSX.
- Vite para desarrollo y compilacion.
- React Router DOM para navegacion.
- React Leaflet y Leaflet para mapas.
- El punto de entrada es `frontend/src/main.jsx`. Monta `App` dentro de `BrowserRouter` y de los proveedores globales de notificaciones, autenticacion, carrito y comparacion.
- Los estilos globales se importan desde `frontend/src/styles/`.

## Estructura de `frontend/src`

| Carpeta | Responsabilidad |
| --- | --- |
| `components/` | Componentes reutilizables: cabecera y pie, busqueda, tarjetas, mapas, filtros, controles de ubicacion, comparacion y proteccion de rutas. |
| `context/` | Estado compartido para sesion/usuario, carrito, comparacion de productos y mensajes toast. |
| `hooks/` | Hooks para llamadas a API, debounce de busqueda, ubicacion, radio y catalogo comercial. |
| `layouts/` | Estructuras comunes de paginas y paneles por rol. |
| `pages/` | Paginas publicas y de cliente. `pages/admin/` y `pages/vendedor/` contienen pantallas de esos paneles. |
| `services/` | Cliente HTTP y catalogo centralizado de funciones de API. |
| `styles/` | CSS base, componentes, distribucion y paginas. |
| `utils/` | Compresion local de imagenes y utilidades de formato. |

Otros archivos relevantes:

- `frontend/src/App.jsx`: rutas de la aplicacion.
- `frontend/src/main.jsx`: montaje de React y proveedores.
- `frontend/vite.config.js`: puerto de desarrollo y proxy de `/api`, `/uploads` y `/media`.
- `frontend/public/`: recursos estaticos incluidos en el frontend.

## Rutas principales

Todas las rutas de `App.jsx` se muestran dentro del layout general, salvo las rutas anidadas que usan el layout de panel.

| Grupo | Rutas |
| --- | --- |
| Publicas | `/`, `/buscar`, `/pastelerias`, `/pastelerias/:idOrSlug`, `/productos`, `/productos/:id`, `/mapa`, `/comparar`, `/comparar-productos`, `/contacto`, `/login`, `/registro`, `/sin-acceso`, `/carrito` |
| Cliente con sesion | `/checkout`, `/pedidos`, `/pedidos/:id`, `/encargos`, `/encargos/:id` |
| Cualquier usuario autenticado | `/perfil`, `/notificaciones` |
| Vendedor | `/vendedor`, `/vendedor/pasteleria`, `/vendedor/productos`, `/vendedor/productos/nuevo`, `/vendedor/productos/:id`, `/vendedor/pedidos`, `/vendedor/encargos`, `/vendedor/resenas`, `/vendedor/clientes` |
| Administrador | `/admin`, `/admin/usuarios`, `/admin/pastelerias`, `/admin/resenas`, `/admin/pedidos`, `/admin/encargos`, `/admin/estadisticas`, `/admin/contacto` |

`RutaProtegida` espera a que se restaure la sesion, envia usuarios no autenticados a `/login` y redirige roles no autorizados a `/sin-acceso`.

## Componentes y estado destacados

- `Cabecera`, `Pie` y `Layout`: estructura comun y navegacion.
- `Buscador`, `LocationFinder`, `RadioUbicacion`, `FiltroTipoPasteleria`, `PasteleriaCard` y `ProductoCard`: catalogo, ubicacion, busqueda y resultados.
- `MapaPastelerias`: mapa con Leaflet.
- `BarraComparacionProductos` y controles de comparacion: seleccion y comparacion de hasta los limites que aplique el estado de la interfaz.
- `AuthContext`: usuario, rol, perfil y operaciones de inicio/cierre de sesion.
- `CartContext`: estado del carrito.
- `ComparacionProductosContext`: productos elegidos para comparar.
- `ToastContext`: mensajes de confirmacion y error.
- `useDebounce`: retraso de valores de busqueda.

## Roles y sesion

Los roles que maneja la interfaz son `cliente`, `vendedor` y `admin`. `AuthContext` restaura el usuario desde `localStorage` y consulta el perfil al backend cuando hay un token. El token y los datos publicos del usuario se guardan bajo las claves `cake_store_token` y `cake_store_usuario`; las llamadas autenticadas agregan `Authorization: Bearer <token>`. Si la API devuelve HTTP 401, el cliente limpia la sesion y emite el evento `cake-store:sesion-expirada`.

La proteccion de rutas en el frontend mejora la navegacion, pero la autorizacion efectiva tambien debe aplicarse en el backend. El registro publico del backend actualmente permite los roles `cliente` y `vendedor`; la creacion o asignacion de administradores no se ofrece como rol de registro publico.

## URLs y llamadas a la API

- Las funciones de dominio estan agrupadas en `frontend/src/services/endpoints.js`; las peticiones pasan por `frontend/src/services/api.js`.
- El cliente usa `fetch`, serializa JSON, admite `FormData`, agrega el JWT cuando corresponde y convierte respuestas no exitosas en errores de API.
- La URL se obtiene de `import.meta.env.VITE_API_URL`. El archivo `frontend/.env.example` propone `http://localhost:4000`.
- En modo desarrollo, si `VITE_API_URL` no esta definido, las rutas relativas se envian mediante el proxy de Vite. El destino del proxy es `VITE_BACKEND_URL`, luego `VITE_API_URL` y, finalmente, `http://localhost:4000`.
- En modo no desarrollo, `api.js` usa `http://localhost:3000` como fallback si `VITE_API_URL` esta vacia. Por eso, al desplegar se debe configurar `VITE_API_URL` con la URL publica real de la API; no se deben incluir credenciales MySQL en el frontend.
- Las imagenes servidas por `/uploads` y `/media` pasan por el proxy local de Vite durante desarrollo.

## Comandos

Desde `frontend/`:

```bash
npm run dev
npm run build
npm run preview
```

