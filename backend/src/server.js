import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { testConnection } from './config/db.js';
import { notFound, errorHandler } from './middleware/error.js';
import { iniciarProgramador } from './services/scheduler.js';

// Rutas
import authRoutes from './routes/auth.routes.js';
import usuariosRoutes from './routes/usuarios.routes.js';
import notificacionesRoutes from './routes/notificaciones.routes.js';
import catalogoRoutes from './routes/catalogo.routes.js';
import geoRoutes from './routes/geo.routes.js';
import pasteleriasRoutes from './routes/pastelerias.routes.js';
import productosRoutes from './routes/productos.routes.js';
import pedidosRoutes from './routes/pedidos.routes.js';
import encargosRoutes from './routes/encargos.routes.js';
import resenasRoutes from './routes/resenas.routes.js';
import vendedorRoutes from './routes/vendedor.routes.js';
import adminRoutes from './routes/admin.routes.js';
import contactoRoutes from './routes/contacto.routes.js';

const app = express();

app.disable('x-powered-by');

// Detras de un proxy (XAMPP, Nginx) para leer bien la IP del cliente.
app.set('trust proxy', 1);

/* ------------------------------------------------------------------ */
/* CORS: solo se permiten los origenes configurados en .env            */
/* ------------------------------------------------------------------ */
app.use(
  cors({
    origin(origin, callback) {
      // Sin origen (curl, Postman, salud) se permite siempre.
      if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origen no permitido por CORS.'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Registro breve de cada peticion (util en desarrollo).
if (!env.isProd) {
  app.use((req, _res, next) => {
    console.log(`[api] ${req.method} ${req.originalUrl}`);
    next();
  });
}

/* ------------------------------------------------------------------ */
/* Archivos subidos (fotografias de productos, logotipos, etc.)        */
/* ------------------------------------------------------------------ */
app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d' }));

/* ------------------------------------------------------------------ */
/* Salud y diagnostico                                                 */
/* ------------------------------------------------------------------ */
app.get('/api/salud', async (_req, res) => {
  try {
    const info = await testConnection();
    res.json({
      ok: true,
      servicio: 'CakeStore API',
      version: info.version,
      base_de_datos: info.db,
      entorno: env.nodeEnv,
      correo: env.mail.resendApiKey ? 'resend' : 'no configurado (correos en cola)',
    });
  } catch (error) {
    res.status(503).json({
      ok: false,
      error: 'No hay conexion con la base de datos. Revise XAMPP e importe database.sql.',
      detalle: env.isProd ? undefined : error.message,
    });
  }
});

/* ------------------------------------------------------------------ */
/* Rutas de la API                                                     */
/* ------------------------------------------------------------------ */
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/notificaciones', notificacionesRoutes);
app.use('/api/geo', geoRoutes);
app.use('/api/pastelerias', pasteleriasRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/encargos', encargosRoutes);
app.use('/api/resenas', resenasRoutes);
app.use('/api/vendedor', vendedorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/contacto', contactoRoutes);
// Catalogo: /api/categorias, /api/alergenos, /api/ingredientes
app.use('/api', catalogoRoutes);

/* ------------------------------------------------------------------ */
/* Frontend compilado (opcional): si existe ./public se sirve la SPA   */
/* ------------------------------------------------------------------ */
const carpetaPublica = path.resolve(process.cwd(), 'public');
app.use(express.static(carpetaPublica));
const carpetaFrontend = path.resolve(process.cwd(), '..', 'frontend', 'dist');
app.use(express.static(carpetaFrontend));

// Fallback de la SPA React para rutas internas (solo peticiones HTML).
app.get('*', (req, res, next) => {
  if (req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/uploads/')) return next();
  if (!req.accepts('html')) return next();
  res.sendFile(path.resolve(carpetaFrontend, 'index.html'), (error) => {
    if (error) next();
  });
});

/* ------------------------------------------------------------------ */
/* 404 y manejador de errores                                          */
/* ------------------------------------------------------------------ */
app.use(notFound);
app.use(errorHandler);

/* ------------------------------------------------------------------ */
/* Arranque                                                            */
/* ------------------------------------------------------------------ */
async function arrancar() {
  try {
    const info = await testConnection();
    console.log(`[db] Conectado a ${info.db} (MariaDB/MySQL ${info.version}).`);
  } catch (error) {
    console.error('[db] No se pudo conectar a la base de datos.');
    console.error('[db] Verifique que XAMPP (MySQL) este iniciado y que database.sql se haya importado.');
    console.error(`[db] Detalle: ${error.message}`);
    process.exit(1);
  }

  iniciarProgramador();

  app.listen(env.port, () => {
    console.log(`\n  CakeStore API escuchando en http://localhost:${env.port}`);
    console.log(`  Salud:  http://localhost:${env.port}/api/salud`);
    console.log(`  CORS:   ${env.corsOrigins.join(', ')}\n`);
  });
}

arrancar();

export default app;
