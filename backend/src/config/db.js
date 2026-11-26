import mysql from 'mysql2/promise';
import { env } from './env.js';

/**
 * Pool unico de conexiones. Todas las consultas de la aplicacion pasan
 * por aqui usando sentencias SQL parametrizadas (evita inyeccion SQL).
 * Las credenciales viven solo en el backend (.env); el frontend nunca
 * las ve.
 */
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4_unicode_ci',
  timezone: 'local',
  dateStrings: false,
  multipleStatements: false,
});

/** Ejecuta una consulta parametrizada y devuelve las filas. */
export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/** Ejecuta una sentencia de escritura y devuelve el objeto resultado. */
export async function execute(sql, params = []) {
  const [result] = await pool.execute(sql, params);
  return result;
}

/** Devuelve la primera fila o null. */
export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows.length ? rows[0] : null;
}

/**
 * Ejecuta varias operaciones dentro de una transaccion.
 * Si la funcion lanza un error se hace ROLLBACK automatico.
 */
export async function withTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function testConnection() {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query('SELECT VERSION() AS version, DATABASE() AS db');
    return rows[0];
  } finally {
    connection.release();
  }
}
