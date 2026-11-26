import bcrypt from 'bcryptjs';
import { pool, query, withTransaction } from '../config/db.js';

const password = process.env.CAKESTORE_DEMO_PASSWORD;
if (!password || password.length < 8 || password.length > 72) {
  throw new Error('Defina CAKESTORE_DEMO_PASSWORD con una contraseña de 8 a 72 caracteres.');
}

const pastelerias = [
  {
    nombre: 'Horno de Barrio San Andrés',
    slug: 'demo-ecatepec-horno-san-andres',
    colonia: 'San Andrés de la Cañada',
    logo: 'horno-san-andres.svg',
    vendedor: 'demo.vendedor01@cakestore.test',
  },
  {
    nombre: 'Dulce Esquina de San Cristóbal',
    slug: 'demo-ecatepec-dulce-esquina',
    colonia: 'San Cristóbal Centro',
    logo: 'dulce-esquina.svg',
    vendedor: 'demo.vendedor02@cakestore.test',
  },
  {
    nombre: 'Repostería La Cucharita',
    slug: 'demo-ecatepec-la-cucharita',
    colonia: 'Santa Clara Coatitla',
    logo: 'la-cucharita.svg',
    vendedor: 'demo.vendedor03@cakestore.test',
  },
  {
    nombre: 'Pasteles Jardines de Morelos',
    slug: 'demo-ecatepec-jardines-morelos',
    colonia: 'Jardines de Morelos',
    logo: 'jardines-morelos.svg',
    vendedor: 'demo.vendedor04@cakestore.test',
  },
  {
    nombre: 'El Rincón del Betún',
    slug: 'demo-ecatepec-rincon-betun',
    colonia: 'San Pedro Xalostoc',
    logo: 'rincon-betun.svg',
    vendedor: 'demo.vendedor05@cakestore.test',
  },
  {
    nombre: 'Dulces del Valle de Aragón',
    slug: 'demo-ecatepec-valle-aragon',
    colonia: 'Valle de Aragón',
    logo: 'valle-aragon.svg',
    vendedor: 'demo.vendedor06@cakestore.test',
  },
];

const productos = [
  {
    nombre: 'Pastel tres leches clásico',
    slug: 'pastel-tres-leches',
    descripcion: 'Bizcocho de vainilla humedecido con mezcla de tres leches y cubierto con crema batida.',
    precio: 350,
    tamano: '20 cm',
    porciones: '10 porciones',
    categoria: 'pasteles',
  },
  {
    nombre: 'Pastel de chocolate intenso',
    slug: 'pastel-chocolate-intenso',
    descripcion: 'Pan de cocoa con relleno de ganache y cobertura de chocolate semiamargo.',
    precio: 420,
    tamano: '20 cm',
    porciones: '10 porciones',
    categoria: 'pasteles',
  },
  {
    nombre: 'Pastel de zanahoria y nuez',
    slug: 'pastel-zanahoria-nuez',
    descripcion: 'Pastel especiado de zanahoria con nuez tostada y betún de queso crema.',
    precio: 390,
    tamano: '20 cm',
    porciones: '10 porciones',
    categoria: 'pasteles',
  },
  {
    nombre: 'Cheesecake de frutos rojos',
    slug: 'cheesecake-frutos-rojos',
    descripcion: 'Tarta cremosa de queso sobre base de galleta y cubierta de frutos rojos.',
    precio: 440,
    tamano: '22 cm',
    porciones: '10 porciones',
    categoria: 'postres-y-tartas',
  },
];

async function crearVendedor(connection, email, indice, hash) {
  await connection.execute(
    `INSERT INTO usuarios (nombre, email, password_hash, rol, estado)
     VALUES (?, ?, ?, 'vendedor', 'activo')
     ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), password_hash = VALUES(password_hash),
                             rol = 'vendedor', estado = 'activo'`,
    [`Vendedor demo ${indice}`, email, hash]
  );
  const [filas] = await connection.execute('SELECT id FROM usuarios WHERE email = ? LIMIT 1', [email]);
  return filas[0].id;
}

async function sembrarPasteleria(pasteleria, indice, hash, categorias) {
  return withTransaction(async (connection) => {
    const usuarioId = await crearVendedor(connection, pasteleria.vendedor, indice, hash);
    await connection.execute(
      `INSERT IGNORE INTO pastelerias
         (usuario_id, nombre, slug, descripcion, tipo, colonia, municipio, estado_geo, pais,
          logo_url, portada_url, estado, tiempo_preparacion_min, acepta_encargos)
       VALUES (?, ?, ?, ?, 'independiente', ?, 'Ecatepec de Morelos', 'Estado de México', 'México',
               ?, ?, 'aprobada', 120, 1)`,
      [
        usuarioId,
        pasteleria.nombre,
        pasteleria.slug,
        'Pastelería independiente de demostración. Productos y precios de muestra para probar CakeStore; no representan una oferta comercial real.',
        pasteleria.colonia,
        `/uploads/demo-pastelerias/logos/${pasteleria.logo}`,
        `/uploads/demo-pastelerias/productos/foto-${String(((indice - 1) * 4) % 12 + 1).padStart(2, '0')}.jpg`,
      ]
    );
    const [tiendas] = await connection.execute('SELECT id FROM pastelerias WHERE slug = ? LIMIT 1', [pasteleria.slug]);
    if (!tiendas.length) throw new Error(`No se pudo crear ${pasteleria.nombre}.`);
    const pasteleriaId = tiendas[0].id;

    for (let dia = 0; dia <= 6; dia += 1) {
      await connection.execute(
        `INSERT IGNORE INTO horarios_pasteleria (pasteleria_id, dia_semana, abre, cierra, cerrado)
         VALUES (?, ?, '09:00:00', '19:00:00', 0)`,
        [pasteleriaId, dia]
      );
    }

    for (let numeroProducto = 0; numeroProducto < productos.length; numeroProducto += 1) {
      const producto = productos[numeroProducto];
      const foto = ((indice - 1) * 4 + numeroProducto) % 12 + 1;
      await connection.execute(
        `INSERT IGNORE INTO productos
           (pasteleria_id, categoria_id, nombre, slug, descripcion, precio, tamano, porciones,
            imagen_url, estado, es_destacado, disponible_hoy, tiempo_preparacion_min)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'publicado', ?, 1, 120)`,
        [
          pasteleriaId,
          categorias[producto.categoria],
          producto.nombre,
          producto.slug,
          producto.descripcion,
          producto.precio,
          producto.tamano,
          producto.porciones,
          `/uploads/demo-pastelerias/productos/foto-${String(foto).padStart(2, '0')}.jpg`,
          numeroProducto === 0 ? 1 : 0,
        ]
      );
      const [articulos] = await connection.execute(
        'SELECT id FROM productos WHERE pasteleria_id = ? AND slug = ? LIMIT 1',
        [pasteleriaId, producto.slug]
      );
      await connection.execute(
        'INSERT IGNORE INTO inventario (producto_id, existencias, minimo_alerta) VALUES (?, 20, 4)',
        [articulos[0].id]
      );
    }

    const [conteo] = await connection.execute(
      'SELECT COUNT(*) AS productos FROM productos WHERE pasteleria_id = ? AND estado = ?',
      [pasteleriaId, 'publicado']
    );
    if (Number(conteo[0].productos) < 4) {
      throw new Error(`${pasteleria.nombre} no alcanzó los cuatro productos publicados.`);
    }
    return { id: pasteleriaId, nombre: pasteleria.nombre, productos: Number(conteo[0].productos) };
  });
}

async function main() {
  const hash = await bcrypt.hash(password, 10);
  const filasCategorias = await query(
    "SELECT slug, id FROM categorias WHERE activa = 1 AND slug IN ('pasteles', 'postres-y-tartas')"
  );
  const categorias = Object.fromEntries(filasCategorias.map((categoria) => [categoria.slug, categoria.id]));
  if (!categorias.pasteles || !categorias['postres-y-tartas']) {
    throw new Error('Faltan las categorías Pasteles o Postres y tartas en la base de datos.');
  }

  const resultado = [];
  for (let indice = 0; indice < pastelerias.length; indice += 1) {
    resultado.push(await sembrarPasteleria(pastelerias[indice], indice + 1, hash, categorias));
  }

  await withTransaction(async (connection) => {
    await connection.execute(
      `INSERT INTO usuarios (nombre, email, password_hash, telefono, rol, estado)
       VALUES ('Cliente demo CakeStore', 'cliente.demo@cakestore.test', ?, '5550100100', 'cliente', 'activo')
       ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), password_hash = VALUES(password_hash),
                               telefono = VALUES(telefono), rol = 'cliente', estado = 'activo'`,
      [hash]
    );
  });

  console.log(JSON.stringify({
    pastelerias: resultado,
    cuentaCliente: 'cliente.demo@cakestore.test',
    cuentasVendedor: pastelerias.map((pasteleria) => pasteleria.vendedor),
    productosPorPasteleria: productos.length,
  }, null, 2));
}

main()
  .catch((error) => {
    console.error('No se pudieron crear las pastelerías de demostración:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
