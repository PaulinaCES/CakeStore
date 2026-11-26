# CakeStore - contexto del backend

## Tecnologias y estructura

API REST de Node.js con Express, JavaScript ES modules, MySQL/MariaDB mediante `mysql2`, validacion con `express-validator` y variables de entorno cargadas con `dotenv`.

| Ruta | Responsabilidad |
| --- | --- |
| `backend/src/server.js` | Configura Express, CORS, archivos estaticos, rutas, control de errores y arranque. Comprueba la conexion MySQL antes de escuchar. |
| `backend/src/config/` | Lectura/validacion de entorno y pool de conexiones MySQL. |
| `backend/src/routes/` | Controladores HTTP organizados por recurso. |
| `backend/src/middleware/` | Autenticacion/autorizacion, vendedor, validacion, subida de imagen y errores. |
| `backend/src/services/` | Logica de pedidos, inventario, geocodificacion, calificaciones, notificaciones, correo y tareas programadas. |
| `backend/src/utils/` | Serializacion y funciones auxiliares. |
| `backend/src/scripts/` | Importacion de base y carga de datos de demostracion. |
| `backend/migrations/` | Migraciones incrementales existentes. |
| `backend/public/` | Recursos publicos locales servidos bajo `/media`. |
| `backend/uploads/` | Destino predeterminado para imagenes subidas; se sirve bajo `/uploads`. |

## Rutas y endpoints

Los prefijos se montan en `backend/src/server.js`. Los endpoints marcados con `:id` usan un identificador de recurso. Los recursos de panel requieren autenticacion y rol correspondiente; los endpoints publicos aplican sus propias reglas de acceso.

| Prefijo | Endpoints disponibles |
| --- | --- |
| `/api/salud` | `GET /api/salud`: estado del servicio y prueba de conexion a la base. |
| `/api/auth` | `POST /registro`, `POST /login`, `GET /perfil`, `POST /logout`. |
| `/api/usuarios` | `PUT /perfil`, `PUT /password`, `PUT /ubicacion`, `GET /mis-resenas`, `GET /pedidos-por-calificar`. |
| `/api/notificaciones` | `GET /`, `GET /no-leidas`, `PUT /leer-todas`, `PUT /:id/leida`, `DELETE /:id`. |
| `/api/geo` | `GET /geocode`, `GET /reverse`, `GET /localidades`. |
| `/api/pastelerias` | `GET /`, `GET /cercanas`, `GET /destacadas`, `GET /comparar`, `GET /:idOrSlug`. |
| `/api/productos` | `GET /`, `GET /populares`, `GET /disponibles-hoy`, `GET /:id`. |
| `/api/pedidos` | `POST /`, `GET /mios`, `GET /:id`, `POST /:id/cancelar`. |
| `/api/encargos` | `POST /`, `GET /mios`, `GET /:id`. |
| `/api/resenas` | `GET /`, `POST /`, `POST /:id/responder`. |
| `/api/vendedor` | Resumen; CRUD de pasteleria, productos e inventario; horarios; `POST /imagen`; pedidos y cambio de estado; clientes; encargos; resenas y respuestas. |
| `/api/admin` | Resumen/estadisticas; usuarios y su estado/rol; pastelerias y aprobacion/rechazo; moderacion de resenas; pedidos, encargos y mensajes de contacto. |
| `/api` | `GET /api/categorias`, `GET /api/alergenos`, `GET /api/ingredientes`. |
| `/api/contacto` | `POST /`. |

Los subrecursos de vendedor y administrador se definen en `backend/src/routes/vendedor.routes.js` y `backend/src/routes/admin.routes.js`. El vendedor esta limitado a su propia pasteleria y a recursos que le pertenecen.

## Autenticacion y autorizacion

- Registro y login usan `bcryptjs`; las contrasenas se almacenan como hashes bcrypt en `usuarios.password_hash`.
- El backend firma JWT con `JWT_SECRET` y `JWT_EXPIRES_IN`. El cliente los envia como `Bearer`.
- `requireAuth` verifica firma y vigencia, vuelve a cargar el usuario desde MySQL y rechaza cuentas suspendidas. `requireRole` limita operaciones por rol.
- Los registros nuevos aceptan `cliente` o `vendedor`; el rol `admin` no se acepta en el registro publico.
- Las consultas de base usan el pool central y parametros SQL.
- CORS permite los origenes listados en `CORS_ORIGINS`.

## Imagenes y archivos

El middleware `backend/src/middleware/upload.js` usa Multer con almacenamiento en disco. Crea la carpeta de destino si no existe, acepta un archivo en el campo `imagen` y limita el tamano con `MAX_UPLOAD_MB` (5 MB por defecto). MIME permitidos: JPEG, PNG, AVIF y WebP. El nombre se genera con marca de tiempo y sufijo aleatorio; la URL publica queda como `/uploads/<archivo>`.

El directorio se controla con `UPLOAD_DIR`, resuelto respecto de la raiz de `backend/` cuando se da una ruta relativa. Express sirve esa carpeta bajo `/uploads`. Los recursos de `backend/public/` se sirven bajo `/media`. El frontend tiene una utilidad que reduce imagenes y las convierte a WebP antes de subirlas.

Para despliegues, el almacenamiento local de uploads debe ser persistente o reemplazarse por un almacenamiento de archivos compatible; un disco efimero puede perder archivos al reiniciar o redeplegar.

## Variables de entorno

Copie `backend/.env.example` a `backend/.env`. No publique el `.env` real ni incluya secretos en el repositorio.

| Variable | Requerida / valor por defecto | Uso |
| --- | --- | --- |
| `NODE_ENV` | Opcional; `development` | Entorno; usa `production` en despliegue. |
| `PORT` | Opcional; `4000` | Puerto HTTP. |
| `DB_HOST` | Opcional; `127.0.0.1` | Host MySQL/MariaDB. |
| `DB_PORT` | Opcional; `3306` | Puerto MySQL/MariaDB. |
| `DB_USER` | Requerida | Usuario de la base de datos. |
| `DB_PASSWORD` | Opcional en desarrollo; obligatorio en produccion | Contrasena de MySQL. |
| `DB_NAME` | Requerida | Base de datos; para este proyecto, `cake_store`. |
| `JWT_SECRET` | Requerida | Clave secreta larga y aleatoria para firmar tokens. |
| `JWT_EXPIRES_IN` | Opcional; `7d` | Vigencia del JWT. |
| `CORS_ORIGINS` | Opcional; `http://localhost:5173` | Origenes permitidos, separados por comas. |
| `MAIL_PROVIDER` | Opcional; `resend` | Proveedor de correo configurado. |
| `RESEND_API_KEY` | Opcional; vacia | Si no se configura, no se envian correos mediante Resend. |
| `MAIL_FROM` | Opcional; remitente local de ejemplo | Remitente de correo. |
| `PUBLIC_API_URL` | Opcional; `http://localhost:4000` | URL publica que usa el backend para construir enlaces. |
| `UPLOAD_DIR` | Opcional; `uploads` | Carpeta de archivos subidos. |
| `MAX_UPLOAD_MB` | Opcional; `5` | Limite de tamano por imagen. |
| `REMINDER_CRON` | Opcional; `*/10 * * * *` | Frecuencia del programador de recordatorios. |
| `NOMINATIM_URL` | Opcional; `https://nominatim.openstreetmap.org` | Servicio de geocodificacion. |
| `NOMINATIM_USER_AGENT` | Opcional; agente de ejemplo | Identificacion de solicitudes a Nominatim. |

## Ejecucion local

Con MySQL/MariaDB iniciado, base importada y `backend/.env` configurado, desde `backend/`:

```bash
npm run dev
npm start
```

La API toma por defecto el puerto `4000`; `GET /api/salud` comprueba el servicio y la conexion a MySQL.

