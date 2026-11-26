# CakeStore - Manual tecnico

Este manual describe la arquitectura actual, la base de datos, la configuracion y los pasos para levantar el proyecto localmente o preparar un despliegue. Los archivos de referencia son [CONTEXTO_FRONTEND.md](./CONTEXTO_FRONTEND.md), [CONTEXTO_BACKEND.md](./CONTEXTO_BACKEND.md), [ESTRUCTURA_BD.sql](./ESTRUCTURA_BD.sql), [database.sql](./database.sql) y [seed_demo.sql](./seed_demo.sql).

## 1. Arquitectura del sistema

CakeStore es una aplicacion web de catalogo y pedidos con tres piezas principales:

```text
Navegador
  React + Vite
       | HTTP/JSON, JWT Bearer; imagenes via /uploads y /media
       v
  API REST Express (Node.js)
       | consultas parametrizadas mediante mysql2
       v
  MySQL / MariaDB (cake_store)

API Express --> almacenamiento local de uploads
API Express --> Nominatim / OpenStreetMap para geocodificacion
API Express --> Resend opcional para correo
```

En desarrollo, el frontend corre normalmente en `http://localhost:5173` y el backend en `http://localhost:4000`. Vite puede reenviar `/api`, `/uploads` y `/media` al backend. Las credenciales de MySQL y el secreto JWT permanecen en el backend.

La interfaz distingue los roles `cliente`, `vendedor` y `admin`. El frontend protege las vistas por sesion/rol; la API vuelve a comprobar identidad, estado de cuenta y permisos. El registro publico admite cliente o vendedor, no administrador.

## 2. Tecnologias

| Area | Tecnologias |
| --- | --- |
| Frontend | React 18, JavaScript/JSX, Vite, React Router DOM, Leaflet y React Leaflet. |
| Backend | Node.js, Express, `mysql2`, `express-validator`, `jsonwebtoken`, `bcryptjs`, `multer`, `dotenv` y `node-cron`. |
| Base de datos | MySQL o MariaDB; `database.sql` indica MariaDB 10.11 con XAMPP como motor probado. |
| Mapas | Leaflet/OpenStreetMap; Nominatim se usa para busqueda geográfica. |
| Correo | Resend opcional. Si no se configura la clave, los correos no se envian por ese proveedor. |
| Imagenes | Multer guarda archivos en disco; el frontend puede reducir y convertir imagenes a WebP antes de subirlas. |

Las versiones instalables se especifican en `frontend/package.json` y `backend/package.json`; los archivos de bloqueo (`package-lock.json`) permiten instalaciones reproducibles con `npm ci`.

## 3. Estructura de carpetas

```text
CakeStore/
├── backend/
│   ├── migrations/       # Migraciones incrementales
│   ├── public/           # Recursos estaticos publicados como /media
│   ├── src/
│   │   ├── config/       # Entorno y pool MySQL
│   │   ├── middleware/   # Auth, permisos, validacion, errores y uploads
│   │   ├── routes/       # Endpoints REST
│   │   ├── scripts/      # Importacion y carga de datos demo
│   │   ├── services/     # Pedidos, inventario, geo, correo, notificaciones
│   │   ├── utils/
│   │   └── server.js
│   ├── uploads/          # Archivos subidos; destino local predeterminado
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/           # Assets estaticos del frontend
│   ├── src/
│   │   ├── components/   # Componentes reutilizables
│   │   ├── context/      # Sesion, carrito, comparacion y avisos
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/        # Paginas publicas, cliente, admin y vendedor
│   │   ├── services/     # Cliente HTTP y endpoints
│   │   ├── styles/
│   │   └── utils/
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
├── database.sql
├── ESTRUCTURA_BD.sql
└── seed_demo.sql
```

### Rutas de interfaz

- Publicas: inicio, busqueda, pastelerias y productos, mapa, comparacion, contacto, login y registro.
- Cliente autenticado: checkout, pedidos, encargos, perfil y notificaciones.
- Vendedor: `/vendedor` y subsecciones para su pasteleria, catalogo, pedidos, agenda, clientes y resenas.
- Administrador: `/admin` y subsecciones para usuarios, pastelerias, resenas, pedidos, encargos, estadisticas y contacto.

El detalle completo de rutas React esta en [CONTEXTO_FRONTEND.md](./CONTEXTO_FRONTEND.md).

## 4. API: endpoints principales

Los prefijos siguientes se sirven desde la API Express. Los endpoints de vendedor y administrador requieren sesion y rol autorizado.

| Prefijo | Operaciones principales |
| --- | --- |
| `/api/salud` | `GET /api/salud`: estado del servicio y conectividad de la base. |
| `/api/auth` | `POST /registro`, `POST /login`, `GET /perfil`, `POST /logout`. |
| `/api/usuarios` | Perfil, contrasena, ubicacion y consultas de compras/reseñas. |
| `/api/pastelerias` | Listado, cercanas, destacadas, comparacion y detalle. |
| `/api/productos` | Listado, populares, disponibles hoy y detalle. |
| `/api/pedidos` | Crear pedido, consultar propios/detalle y cancelar. |
| `/api/encargos` | Crear encargo y consultar propios/detalle. |
| `/api/notificaciones` | Listar, contar no leidas, marcar leidas y eliminar propias. |
| `/api/resenas` | Consultar, crear y responder reseñas. |
| `/api/geo` | Geocodificacion, geocodificacion inversa y localidades. |
| `/api/vendedor` | Gestion de la propia pasteleria, productos, inventario, horarios, pedidos, encargos y resenas; incluye `POST /imagen`. |
| `/api/admin` | Resumen, usuarios, aprobacion de pastelerias, moderacion y consultas administrativas. |
| `/api/categorias`, `/api/alergenos`, `/api/ingredientes` | Catalogos de referencia. |
| `/api/contacto` | Envio y gestion administrativa de mensajes. |

Las rutas detalladas y metodos HTTP estan en [CONTEXTO_BACKEND.md](./CONTEXTO_BACKEND.md).

## 5. Base de datos `cake_store`

El esquema contiene 16 tablas, InnoDB, `utf8mb4`, claves primarias, claves unicas, indices de consulta, relaciones foraneas y algunas restricciones `CHECK`.

| Grupo | Tablas |
| --- | --- |
| Cuentas y negocios | `usuarios`, `pastelerias`, `horarios_pasteleria` |
| Catalogo | `categorias`, `alergenos`, `ingredientes`, `productos`, `producto_ingredientes`, `producto_alergenos`, `inventario` |
| Operacion | `pedidos`, `pedido_detalles`, `encargos` |
| Reputacion y avisos | `resenas`, `notificaciones` |
| Contacto | `mensajes_contacto` |

Relaciones centrales:

- Una cuenta de vendedor puede ser propietaria de una pasteleria; las pastelerias agrupan horarios y productos.
- Cada producto puede asociarse a una categoria, inventario, ingredientes y alergenos.
- Los pedidos relacionan cliente y pasteleria; `pedido_detalles` conserva productos, cantidades y precios del pedido.
- Los encargos relacionan cliente, pasteleria y, opcionalmente, un producto.
- Las resenas pueden referenciar pedidos/encargos; las notificaciones pueden referenciar pedidos/encargos.
- Las claves foraneas definen eliminacion en cascada, restriccion o puesta a `NULL` segun el tipo de relacion.

[ESTRUCTURA_BD.sql](./ESTRUCTURA_BD.sql) contiene exclusivamente la definicion de las tablas; no crea ni elimina la base y no inserta datos. [database.sql](./database.sql) incluye DDL y registros de demostracion. [seed_demo.sql](./seed_demo.sql) agrega registros demo adicionales.

## 6. Variables de entorno

### Backend

Copiar `backend/.env.example` como `backend/.env` y sustituir todos los valores de ejemplo por valores del entorno:

| Variable | Descripcion |
| --- | --- |
| `NODE_ENV`, `PORT` | Entorno y puerto HTTP; el puerto predeterminado es `4000`. |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexion MySQL/MariaDB. `DB_USER` y `DB_NAME` son obligatorias; en produccion tambien se exige `DB_PASSWORD`. |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Firma y vigencia de tokens. `JWT_SECRET` es obligatoria y debe ser larga, aleatoria y distinta por entorno. |
| `CORS_ORIGINS` | Origenes web autorizados, separados por comas. |
| `MAIL_PROVIDER`, `RESEND_API_KEY`, `MAIL_FROM` | Configuracion de correo opcional. Sin clave de Resend no se envian correos por ese proveedor. |
| `PUBLIC_API_URL` | URL publica de la API. |
| `UPLOAD_DIR`, `MAX_UPLOAD_MB` | Directorio persistente de imagenes y limite de subida (5 MB por defecto). |
| `REMINDER_CRON` | Frecuencia del proceso de recordatorios. |
| `NOMINATIM_URL`, `NOMINATIM_USER_AGENT` | Servicio y agente de geocodificacion. |

### Frontend

- `VITE_API_URL`: URL completa del backend. El ejemplo local es `http://localhost:4000`.
- `VITE_BACKEND_URL`: destino alternativo del proxy de desarrollo; si no se define, Vite usa `VITE_API_URL` o `http://localhost:4000`.
- Para produccion configure `VITE_API_URL` como variable de compilacion con la URL publica HTTPS de la API. No coloque credenciales de base de datos ni `JWT_SECRET` en variables `VITE_*`.
- Si no se configura `VITE_API_URL` en un build de produccion, el cliente HTTP tiene un fallback local a `http://localhost:3000`; por tanto, no se debe depender de ese fallback al desplegar.

No subir los archivos `.env` reales al repositorio ni publicarlos en logs o documentacion.

## 7. Instalacion local con XAMPP

### Requisitos

- Node.js y npm instalados.
- XAMPP con MySQL/MariaDB iniciado.
- Acceso a phpMyAdmin.

### Pasos

1. Inicie **MySQL** desde el panel de XAMPP.
2. Importe la base desde phpMyAdmin:
   - Para una instalacion local limpia de desarrollo, importe `database.sql`. **Este script ejecuta `DROP DATABASE IF EXISTS cake_store` y recrea la base**, por lo que elimina la base anterior y carga datos/cuentas de demostracion. No ejecutarlo sobre datos que quiera conservar ni en produccion.
   - `ESTRUCTURA_BD.sql` es solo para crear tablas en una base `cake_store` que ya exista y este vacia. No carga catalogos ni usuarios; por si solo no deja el sistema listo para usar.
3. Opcionalmente, importe `seed_demo.sql` despues de `database.sql` para agregar los datos de muestra adicionales. Este seed presupone los registros base de demostracion de `database.sql`, incluido `vendedor1@cakestore.demo`; no es un instalador independiente. No es necesario para produccion.
4. Configure `backend/.env` a partir de `backend/.env.example`. Ingrese credenciales MySQL validas, una clave `JWT_SECRET` aleatoria y los origenes locales de frontend. No asuma una contrasena concreta de XAMPP: use la que tenga configurada en su instancia.
5. Instale y arranque el backend en una terminal:

   ```bash
   cd backend
   npm ci
   npm run dev
   ```

   Debe iniciar en `http://localhost:4000`; valide la conexion en `http://localhost:4000/api/salud`.
6. Configure `frontend/.env` con `VITE_API_URL=http://localhost:4000`. Instale y arranque el frontend en otra terminal:

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

7. Abra `http://localhost:5173`. Si cambia archivos `.env`, reinicie el proceso de desarrollo que los consume.

## 8. Preparacion y despliegue

1. **Base de datos:** aprovisione una instancia MySQL/MariaDB accesible desde el backend. Cree `cake_store` y aplique el esquema revisado. No importe `database.sql` en produccion porque elimina y recrea la base y contiene datos de prueba. No importe `seed_demo.sql` en produccion. Planifique por separado la creacion segura del primer administrador y los datos de catalogo iniciales.
2. **Backend:** publique `backend/` en un servicio Node (por ejemplo, Render). Configure las variables de backend en el panel seguro del proveedor: `NODE_ENV=production`, `PORT` segun la plataforma, credenciales MySQL, un `JWT_SECRET` fuerte, `CORS_ORIGINS` con el dominio exacto del frontend y `PUBLIC_API_URL` con la URL HTTPS de la API.
3. **Frontend:** ejecute `npm ci` y `npm run build` en `frontend/`; publique `frontend/dist` como sitio estatico (por ejemplo, Vercel). Configure `VITE_API_URL` con la URL HTTPS de la API durante la compilacion.
4. **Uploads:** el backend guarda imagenes en disco bajo `UPLOAD_DIR` y las sirve en `/uploads`. Asegure almacenamiento persistente en el host o adapte la infraestructura a un servicio persistente de archivos antes de depender de imagenes subidas en produccion.
5. **Correo y geocodificacion:** configure `RESEND_API_KEY` y un remitente verificado si se requieren correos reales. Respete la politica de uso de Nominatim; verifique disponibilidad y limite de peticiones del proveedor antes de operar publicamente.
6. **Verificacion:** compruebe `GET /api/salud`, el CORS desde el dominio desplegado, login con cuentas aprovisionadas, lectura del catalogo, carga de imagenes y persistencia de los archivos tras reinicios.
7. **Seguridad:** use HTTPS, contrasenas fuertes, copias de seguridad y un usuario MySQL con privilegios minimos; no despliegue datos demo ni secretos y no exponga la base de datos directamente al navegador.

Las plataformas y servicios mencionados son opciones de despliegue; se deben configurar y validar con sus propios limites, almacenamiento y politicas vigentes.

