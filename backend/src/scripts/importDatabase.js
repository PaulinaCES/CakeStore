/**
 * Importa database.sql en MariaDB/MySQL (XAMPP).
 *
 * Uso:
 *   npm run db:import            -> pide confirmacion antes de importar
 *   npm run db:import -- --si    -> importa sin preguntar
 *
 * Necesita privilegios de administrador de MySQL porque database.sql crea
 * la base de datos, el usuario de aplicacion y sus permisos. Por eso se
 * conecta como root (configurable con DB_ROOT_USER / DB_ROOT_PASSWORD).
 *
 * NOTA: database.sql elimina y vuelve a crear la base de datos "cake_store",
 * por lo que la importacion borra los datos existentes.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..', '..');
const raizProyecto = path.resolve(backendRoot, '..');
const archivoSql = path.resolve(raizProyecto, 'database.sql');

const host = process.env.DB_ROOT_HOST || process.env.DB_HOST || '127.0.0.1';
const port = Number(process.env.DB_ROOT_PORT || process.env.DB_PORT || 3306);
const user = process.env.DB_ROOT_USER || 'root';
const password = process.env.DB_ROOT_PASSWORD ?? '';
const sinConfirmar = process.argv.includes('--si') || process.argv.includes('-y');

function confirmar(pregunta) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(pregunta, (respuesta) => {
      rl.close();
      resolve(/^s(y)?$/i.test(respuesta.trim()));
    });
  });
}

async function main() {
  if (!fs.existsSync(archivoSql)) {
    console.error(`No se encontro el archivo: ${archivoSql}`);
    process.exit(1);
  }

  console.log('=====================================================');
  console.log(' CakeStore - Importacion de la base de datos');
  console.log('=====================================================');
  console.log(` Archivo : ${archivoSql}`);
  console.log(` Servidor: ${host}:${port}  (usuario: ${user})`);
  console.log('-----------------------------------------------------');
  console.log(' ATENCION: este proceso ELIMINA y vuelve a crear la base');
  console.log(' de datos "cake_store" junto con sus datos de prueba.');
  console.log('-----------------------------------------------------');

  if (!sinConfirmar) {
    const ok = await confirmar('¿Desea continuar? (s/N): ');
    if (!ok) {
      console.log('Importacion cancelada.');
      return;
    }
  }

  const sql = fs.readFileSync(archivoSql, 'utf8');

  let conexion;
  try {
    conexion = await mysql.createConnection({
      host,
      port,
      user,
      password,
      multipleStatements: true,
      charset: 'utf8mb4',
    });
  } catch (error) {
    console.error('\nNo se pudo conectar a MySQL.');
    console.error('Verifique que XAMPP tenga el servicio MySQL iniciado y que la');
    console.error('contrasena de root sea la correcta (variable DB_ROOT_PASSWORD).');
    console.error(`Detalle: ${error.message}`);
    process.exit(1);
  }

  try {
    await conexion.query(sql);
    console.log('\nBase de datos importada correctamente.');
    console.log('Base creada: cake_store');
    console.log('Usuario de la API: cake_store_app (contraseña en backend/.env)');
    console.log('\nCuentas de prueba (contraseña: Demo1234!):');
    console.log('  admin@cakestore.demo      (administrador)');
    console.log('  vendedor1@cakestore.demo  (vendedor aprobado)');
    console.log('  cliente1@cakestore.demo   (cliente)');
  } catch (error) {
    console.error('\nOcurrio un error al importar database.sql:');
    console.error(error.message);
    process.exit(1);
  } finally {
    await conexion.end();
  }
}

main();
