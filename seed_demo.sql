-- CakeStore: datos de demostración compatibles con database.sql.
-- Importe este archivo dentro de la base cake_store, después de database.sql.
-- Solo para desarrollo/local; no importar en producción.
-- No elimina ni reemplaza datos existentes. Los nombres, precios e inventario
-- son de muestra; las pastelerías no representan negocios reales.

USE cake_store;
SET NAMES utf8mb4;
START TRANSACTION;

-- Categoría adicional para la sugerencia "Sin gluten".
INSERT IGNORE INTO categorias (nombre, slug, descripcion, orden, activa)
VALUES ('Sin gluten', 'sin-gluten', 'Productos de muestra identificados como sin gluten; verificar ingredientes y manipulación con el vendedor.', 7, 1);

-- Copia el hash de la cuenta vendedora demo existente; no almacena contraseñas en texto.
INSERT IGNORE INTO usuarios (nombre, email, password_hash, rol, estado)
SELECT 'Vendedor demo semilla 1', 'seed.demo.vendedor01@cakestore.demo', origen.password_hash, 'vendedor', 'activo'
  FROM usuarios origen
 WHERE origen.email = 'vendedor1@cakestore.demo';

INSERT IGNORE INTO usuarios (nombre, email, password_hash, rol, estado)
SELECT 'Vendedor demo semilla 2', 'seed.demo.vendedor02@cakestore.demo', origen.password_hash, 'vendedor', 'activo'
  FROM usuarios origen
 WHERE origen.email = 'vendedor1@cakestore.demo';

-- logo_url queda NULL para que la interfaz muestre el texto "Sin logo".
-- No se incluyen direcciones exactas ni coordenadas inventadas.
INSERT IGNORE INTO pastelerias
  (usuario_id, nombre, slug, descripcion, tipo, municipio, estado_geo, pais,
   logo_url, portada_url, estado, calificacion_promedio, total_resenas,
   tiempo_preparacion_min, envio_base, acepta_encargos, aprobada_en)
SELECT u.id, 'Pastelería de Muestra Ecatepec', 'demo-seed-ecatepec',
       'Negocio ficticio de demostración para probar búsqueda y catálogo de CakeStore.',
       'independiente', 'Ecatepec de Morelos', 'Estado de México', 'México',
       NULL, NULL, 'aprobada', 0.00, 0, 60, 0.00, 1, NOW()
  FROM usuarios u
 WHERE u.email = 'seed.demo.vendedor01@cakestore.demo';

INSERT IGNORE INTO pastelerias
  (usuario_id, nombre, slug, descripcion, tipo, municipio, estado_geo, pais,
   logo_url, portada_url, estado, calificacion_promedio, total_resenas,
   tiempo_preparacion_min, envio_base, acepta_encargos, aprobada_en)
SELECT u.id, 'Repostería de Prueba San Cristóbal', 'demo-seed-san-cristobal',
       'Negocio ficticio de demostración para probar búsqueda y catálogo de CakeStore.',
       'independiente', 'Ecatepec de Morelos', 'Estado de México', 'México',
       NULL, NULL, 'aprobada', 0.00, 0, 60, 0.00, 1, NOW()
  FROM usuarios u
 WHERE u.email = 'seed.demo.vendedor02@cakestore.demo';

-- Horario de muestra para que las fichas del directorio tengan horario.
INSERT IGNORE INTO horarios_pasteleria (pasteleria_id, dia_semana, abre, cierra, cerrado)
SELECT p.id, dias.dia, '09:00:00', '18:00:00', 0
  FROM pastelerias p
 CROSS JOIN (
   SELECT 0 AS dia UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL
   SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6
 ) dias
 WHERE p.slug IN ('demo-seed-ecatepec', 'demo-seed-san-cristobal');

-- Dos productos de muestra por cada término sugerido. Las fotos apuntan a
-- fotografías locales ya existentes en backend/uploads/demo-pastelerias/productos.
INSERT IGNORE INTO productos
  (pasteleria_id, categoria_id, nombre, slug, descripcion, precio, tamano,
   porciones, imagen_url, estado, es_destacado, disponible_hoy, tiempo_preparacion_min)
SELECT p.id, c.id, d.nombre, d.slug, d.descripcion, d.precio, d.tamano,
       d.porciones, d.imagen_url, 'publicado', 0, 1, 60
  FROM (
    SELECT 'demo-seed-ecatepec' AS pasteleria_slug, 'pasteles' AS categoria_slug,
           'Pastel de chocolate amargo de muestra' AS nombre, 'seed-pastel-chocolate-amargo' AS slug,
           'Pastel de cocoa con ganache; producto ficticio para probar la búsqueda.' AS descripcion,
           420.00 AS precio, '20 cm' AS tamano, '10 porciones' AS porciones,
           '/uploads/demo-pastelerias/productos/foto-02.jpg' AS imagen_url
    UNION ALL SELECT 'demo-seed-san-cristobal', 'pasteles',
           'Pastel de chocolate y avellana de muestra', 'seed-pastel-chocolate-avellana',
           'Pastel de chocolate con avellana; producto ficticio para probar la búsqueda.',
           460.00, '22 cm', '12 porciones', '/uploads/demo-pastelerias/productos/foto-09.jpg'
    UNION ALL SELECT 'demo-seed-ecatepec', 'postres-y-tartas',
           'Cheesecake de frutos rojos de muestra', 'seed-cheesecake-frutos-rojos',
           'Tarta de queso con frutos rojos; producto ficticio para probar la búsqueda.',
           440.00, '22 cm', '10 porciones', '/uploads/demo-pastelerias/productos/foto-03.jpg'
    UNION ALL SELECT 'demo-seed-san-cristobal', 'postres-y-tartas',
           'Cheesecake de limón de muestra', 'seed-cheesecake-limon',
           'Tarta de queso con limón; producto ficticio para probar la búsqueda.',
           430.00, '22 cm', '10 porciones', '/uploads/demo-pastelerias/productos/foto-10.jpg'
    UNION ALL SELECT 'demo-seed-ecatepec', 'cupcakes',
           'Cupcakes de vainilla de muestra', 'seed-cupcakes-vainilla',
           'Cupcakes de vainilla con betún; producto ficticio para probar la búsqueda.',
           180.00, NULL, '6 piezas', '/uploads/demo-pastelerias/productos/foto-04.jpg'
    UNION ALL SELECT 'demo-seed-san-cristobal', 'cupcakes',
           'Cupcakes de chocolate de muestra', 'seed-cupcakes-chocolate',
           'Cupcakes de chocolate; producto ficticio para probar la búsqueda.',
           195.00, NULL, '6 piezas', '/uploads/demo-pastelerias/productos/foto-11.jpg'
    UNION ALL SELECT 'demo-seed-ecatepec', 'panaderia',
           'Pan de elote de muestra', 'seed-pan-elote',
           'Pan dulce de elote; producto ficticio para probar la búsqueda.',
           160.00, 'Pan mediano', '8 porciones', '/uploads/demo-pastelerias/productos/foto-05.jpg'
    UNION ALL SELECT 'demo-seed-san-cristobal', 'panaderia',
           'Conchas de vainilla de muestra', 'seed-conchas-vainilla',
           'Conchas de vainilla; producto ficticio para probar la búsqueda.',
           120.00, NULL, '6 piezas', '/uploads/demo-pastelerias/productos/foto-12.jpg'
    UNION ALL SELECT 'demo-seed-ecatepec', 'sin-gluten',
           'Pastel de almendra sin gluten de muestra', 'seed-pastel-almendra-sin-gluten',
           'Producto de muestra; confirmar ingredientes y manipulación para evitar contaminación cruzada.',
           480.00, '20 cm', '8 porciones', '/uploads/demo-pastelerias/productos/foto-06.jpg'
    UNION ALL SELECT 'demo-seed-san-cristobal', 'sin-gluten',
           'Brownie de cacao sin gluten de muestra', 'seed-brownie-cacao-sin-gluten',
           'Producto de muestra; confirmar ingredientes y manipulación para evitar contaminación cruzada.',
           210.00, NULL, '6 piezas', '/uploads/demo-pastelerias/productos/foto-01.jpg'
    UNION ALL SELECT 'demo-seed-ecatepec', 'bebidas',
           'Chocolate caliente de muestra', 'seed-chocolate-caliente',
           'Bebida de chocolate preparada al momento; producto ficticio de demostración.',
           65.00, '355 ml', NULL, '/uploads/demo-pastelerias/productos/foto-07.jpg'
    UNION ALL SELECT 'demo-seed-san-cristobal', 'bebidas',
           'Limonada de frutos rojos de muestra', 'seed-limonada-frutos-rojos',
           'Bebida de limón con frutos rojos; producto ficticio de demostración.',
           58.00, '500 ml', NULL, '/uploads/demo-pastelerias/productos/foto-02.jpg'
    UNION ALL SELECT 'demo-seed-ecatepec', 'galletas',
           'Galletas de avena de muestra', 'seed-galletas-avena',
           'Galletas horneadas de avena; producto ficticio para probar la búsqueda.',
           95.00, NULL, '6 piezas', '/uploads/demo-pastelerias/productos/foto-08.jpg'
    UNION ALL SELECT 'demo-seed-san-cristobal', 'galletas',
           'Galletas con chispas de chocolate de muestra', 'seed-galletas-chispas',
           'Galletas con chispas de chocolate; producto ficticio para probar la búsqueda.',
           105.00, NULL, '6 piezas', '/uploads/demo-pastelerias/productos/foto-03.jpg'
  ) d
  JOIN pastelerias p ON p.slug = d.pasteleria_slug
  JOIN categorias c ON c.slug = d.categoria_slug AND c.activa = 1;

INSERT IGNORE INTO inventario (producto_id, existencias, minimo_alerta)
SELECT pr.id, 20, 4
  FROM productos pr
  JOIN pastelerias p ON p.id = pr.pasteleria_id
 WHERE p.slug IN ('demo-seed-ecatepec', 'demo-seed-san-cristobal')
   AND pr.slug LIKE 'seed-%';

COMMIT;

-- Comprobación rápida después de importar.
SELECT c.nombre AS categoria, COUNT(pr.id) AS productos_demo
  FROM categorias c
  JOIN productos pr ON pr.categoria_id = c.id
  JOIN pastelerias p ON p.id = pr.pasteleria_id
 WHERE p.slug IN ('demo-seed-ecatepec', 'demo-seed-san-cristobal')
 GROUP BY c.id, c.nombre
 ORDER BY c.orden, c.nombre;
