-- =====================================================================
--  CakeStore - Base de datos completa (MariaDB / MySQL)
--  Motor probado: MariaDB 10.11 (XAMPP)
--
--  IMPORTANTE SOBRE LOS DATOS DE PRUEBA
--  ------------------------------------------------------------------
--  Todos los registros marcados con "[DEMO]" son DATOS DE PRUEBA creados
--  para poder probar la plataforma. NO representan establecimientos,
--  personas, precios ni calificaciones reales. Deben eliminarse antes de
--  incorporar pastelerias reales.
--
--  Usuarios de prueba (todos con la misma contrasena: Demo1234! )
--    admin@cakestore.demo      -> ADMINISTRADOR
--    vendedor1@cakestore.demo  -> VENDEDOR (pasteleria aprobada)
--    vendedor2@cakestore.demo  -> VENDEDOR (pasteleria aprobada)
--    vendedor3@cakestore.demo  -> VENDEDOR (pasteleria aprobada)
--    vendedor4@cakestore.demo  -> VENDEDOR (pasteleria aprobada)
--    vendedor5@cakestore.demo  -> VENDEDOR (pasteleria aprobada)
--    vendedor6@cakestore.demo  -> VENDEDOR (pasteleria pendiente de aprobar)
--    vendedor7@cakestore.demo  -> VENDEDOR (pasteleria pendiente de aprobar)
--    cliente1@cakestore.demo   -> CLIENTE
--    cliente2@cakestore.demo   -> CLIENTE
--    cliente3@cakestore.demo   -> CLIENTE
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP DATABASE IF EXISTS cake_store;
CREATE DATABASE cake_store
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cake_store;

-- =====================================================================
-- 1. USUARIOS
-- =====================================================================
CREATE TABLE usuarios (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre          VARCHAR(120)  NOT NULL,
  email           VARCHAR(160)  NOT NULL,
  password_hash   VARCHAR(255)  NOT NULL,
  telefono        VARCHAR(30)   NULL,
  rol             ENUM('admin','vendedor','cliente') NOT NULL DEFAULT 'cliente',
  estado          ENUM('activo','suspendido')        NOT NULL DEFAULT 'activo',
  avatar_url      VARCHAR(255)  NULL,
  calle           VARCHAR(180)  NULL,
  colonia         VARCHAR(120)  NULL,
  municipio       VARCHAR(120)  NULL,
  estado_geo      VARCHAR(120)  NULL,
  codigo_postal   VARCHAR(10)   NULL,
  lat             DECIMAL(10,7) NULL,
  lng             DECIMAL(10,7) NULL,
  acepta_correos  TINYINT(1)    NOT NULL DEFAULT 1,
  email_verificado TINYINT(1)   NOT NULL DEFAULT 0,
  ultimo_acceso   DATETIME      NULL,
  creado_en       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email),
  KEY idx_usuarios_rol (rol),
  KEY idx_usuarios_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 2. PASTELERIAS
-- =====================================================================
CREATE TABLE pastelerias (
  id                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id            INT UNSIGNED NOT NULL,
  nombre                VARCHAR(160) NOT NULL,
  slug                  VARCHAR(180) NOT NULL,
  descripcion           TEXT         NULL,
  tipo                  ENUM('comercial','independiente') NOT NULL DEFAULT 'independiente',
  telefono              VARCHAR(30)  NULL,
  whatsapp              VARCHAR(30)  NULL,
  email                 VARCHAR(160) NULL,
  sitio_web             VARCHAR(255) NULL,
  calle                 VARCHAR(180) NULL,
  numero                VARCHAR(20)  NULL,
  colonia               VARCHAR(120) NULL,
  municipio             VARCHAR(120) NULL,
  estado_geo            VARCHAR(120) NULL,
  codigo_postal         VARCHAR(10)  NULL,
  pais                  VARCHAR(80)  NOT NULL DEFAULT 'Mexico',
  lat                   DECIMAL(10,7) NULL,
  lng                   DECIMAL(10,7) NULL,
  logo_url              VARCHAR(255) NULL,
  portada_url           VARCHAR(255) NULL,
  estado                ENUM('pendiente','aprobada','rechazada','suspendida') NOT NULL DEFAULT 'pendiente',
  motivo_rechazo        VARCHAR(255) NULL,
  calificacion_promedio DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  total_resenas         INT UNSIGNED NOT NULL DEFAULT 0,
  tiempo_preparacion_min INT UNSIGNED NOT NULL DEFAULT 60,
  envio_base            DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  acepta_encargos       TINYINT(1)   NOT NULL DEFAULT 1,
  aprobada_en           DATETIME     NULL,
  creado_en             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pastelerias_slug (slug),
  KEY idx_pastelerias_estado (estado),
  KEY idx_pastelerias_tipo (tipo),
  KEY idx_pastelerias_usuario (usuario_id),
  KEY idx_pastelerias_ubicacion (lat, lng),
  KEY idx_pastelerias_municipio (municipio),
  FULLTEXT KEY ft_pastelerias_busqueda (nombre, descripcion, colonia, municipio),
  CONSTRAINT fk_pastelerias_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 3. HORARIOS DE PASTELERIA
-- =====================================================================
CREATE TABLE horarios_pasteleria (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  pasteleria_id INT UNSIGNED NOT NULL,
  dia_semana    TINYINT UNSIGNED NOT NULL COMMENT '0=Domingo, 1=Lunes ... 6=Sabado',
  abre          TIME NULL,
  cierra        TIME NULL,
  cerrado       TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_horario_dia (pasteleria_id, dia_semana),
  CONSTRAINT fk_horarios_pasteleria FOREIGN KEY (pasteleria_id)
    REFERENCES pastelerias (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 4. CATEGORIAS
-- =====================================================================
CREATE TABLE categorias (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(100) NOT NULL,
  slug        VARCHAR(120) NOT NULL,
  descripcion VARCHAR(255) NULL,
  imagen_url  VARCHAR(255) NULL,
  icono       VARCHAR(50)  NULL,
  orden       INT NOT NULL DEFAULT 0,
  activa      TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categorias_slug (slug),
  KEY idx_categorias_orden (orden)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 5. ALERGENOS
-- =====================================================================
CREATE TABLE alergenos (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(80)  NOT NULL,
  slug        VARCHAR(100) NOT NULL,
  icono       VARCHAR(50)  NULL,
  descripcion VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_alergenos_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 6. INGREDIENTES
-- =====================================================================
CREATE TABLE ingredientes (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(120) NOT NULL,
  slug        VARCHAR(140) NOT NULL,
  alergeno_id INT UNSIGNED NULL,
  descripcion VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ingredientes_slug (slug),
  KEY idx_ingredientes_alergeno (alergeno_id),
  CONSTRAINT fk_ingredientes_alergeno FOREIGN KEY (alergeno_id)
    REFERENCES alergenos (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 7. PRODUCTOS
-- =====================================================================
CREATE TABLE productos (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  pasteleria_id INT UNSIGNED NOT NULL,
  categoria_id  INT UNSIGNED NULL,
  nombre      VARCHAR(160) NOT NULL,
  slug        VARCHAR(180) NOT NULL,
  descripcion TEXT NULL,
  precio      DECIMAL(10,2) NOT NULL,
  precio_oferta DECIMAL(10,2) NULL,
  tamano      VARCHAR(80)  NULL,
  porciones   VARCHAR(60)  NULL,
  imagen_url  VARCHAR(255) NULL,
  estado      ENUM('borrador','publicado','pausado') NOT NULL DEFAULT 'borrador',
  es_destacado TINYINT(1) NOT NULL DEFAULT 0,
  disponible_hoy TINYINT(1) NOT NULL DEFAULT 1,
  tiempo_preparacion_min INT UNSIGNED NULL,
  creado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_productos_slug (pasteleria_id, slug),
  KEY idx_productos_pasteleria (pasteleria_id),
  KEY idx_productos_categoria (categoria_id),
  KEY idx_productos_estado (estado),
  KEY idx_productos_precio (precio),
  KEY idx_productos_destacado (es_destacado),
  FULLTEXT KEY ft_productos_busqueda (nombre, descripcion),
  CONSTRAINT fk_productos_pasteleria FOREIGN KEY (pasteleria_id)
    REFERENCES pastelerias (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_productos_categoria FOREIGN KEY (categoria_id)
    REFERENCES categorias (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_productos_precio CHECK (precio >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 8. PRODUCTO <-> INGREDIENTES
-- =====================================================================
CREATE TABLE producto_ingredientes (
  producto_id   INT UNSIGNED NOT NULL,
  ingrediente_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (producto_id, ingrediente_id),
  KEY idx_pi_ingrediente (ingrediente_id),
  CONSTRAINT fk_pi_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pi_ingrediente FOREIGN KEY (ingrediente_id)
    REFERENCES ingredientes (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 9. PRODUCTO <-> ALERGENOS
-- =====================================================================
CREATE TABLE producto_alergenos (
  producto_id INT UNSIGNED NOT NULL,
  alergeno_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (producto_id, alergeno_id),
  KEY idx_pa_alergeno (alergeno_id),
  CONSTRAINT fk_pa_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pa_alergeno FOREIGN KEY (alergeno_id)
    REFERENCES alergenos (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 10. INVENTARIO
-- =====================================================================
CREATE TABLE inventario (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  producto_id    INT UNSIGNED NOT NULL,
  existencias    INT NOT NULL DEFAULT 0,
  minimo_alerta  INT NOT NULL DEFAULT 3,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inventario_producto (producto_id),
  KEY idx_inventario_existencias (existencias),
  CONSTRAINT fk_inventario_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_inventario_existencias CHECK (existencias >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 11. PEDIDOS
-- =====================================================================
CREATE TABLE pedidos (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  folio          VARCHAR(24) NOT NULL,
  cliente_id     INT UNSIGNED NOT NULL,
  pasteleria_id  INT UNSIGNED NOT NULL,
  estado         ENUM('pendiente','confirmado','en_preparacion','listo','entregado','cancelado')
                 NOT NULL DEFAULT 'pendiente',
  tipo_entrega   ENUM('recoger','domicilio') NOT NULL DEFAULT 'recoger',
  subtotal       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  costo_envio    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  direccion_entrega VARCHAR(255) NULL,
  lat_entrega    DECIMAL(10,7) NULL,
  lng_entrega    DECIMAL(10,7) NULL,
  fecha_entrega  DATETIME NULL,
  metodo_pago    ENUM('efectivo','transferencia','tarjeta') NOT NULL DEFAULT 'efectivo',
  nota_cliente   VARCHAR(500) NULL,
  nota_vendedor  VARCHAR(500) NULL,
  recordatorio_enviado TINYINT(1) NOT NULL DEFAULT 0,
  creado_en      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pedidos_folio (folio),
  KEY idx_pedidos_cliente (cliente_id),
  KEY idx_pedidos_pasteleria (pasteleria_id),
  KEY idx_pedidos_estado (estado),
  KEY idx_pedidos_entrega (fecha_entrega),
  CONSTRAINT fk_pedidos_cliente FOREIGN KEY (cliente_id)
    REFERENCES usuarios (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pedidos_pasteleria FOREIGN KEY (pasteleria_id)
    REFERENCES pastelerias (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 12. DETALLES DE PEDIDO
-- =====================================================================
CREATE TABLE pedido_detalles (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  pedido_id       INT UNSIGNED NOT NULL,
  producto_id     INT UNSIGNED NULL,
  nombre_producto VARCHAR(160) NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  cantidad        INT UNSIGNED NOT NULL,
  subtotal        DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_detalles_pedido (pedido_id),
  KEY idx_detalles_producto (producto_id),
  CONSTRAINT fk_detalles_pedido FOREIGN KEY (pedido_id)
    REFERENCES pedidos (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_detalles_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_detalles_cantidad CHECK (cantidad > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 13. ENCARGOS ESPECIALES (agenda de encargos)
-- =====================================================================
CREATE TABLE encargos (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  folio           VARCHAR(24) NOT NULL,
  cliente_id      INT UNSIGNED NULL,
  pasteleria_id   INT UNSIGNED NOT NULL,
  cliente_nombre  VARCHAR(120) NOT NULL,
  cliente_email   VARCHAR(160) NOT NULL,
  cliente_telefono VARCHAR(30) NULL,
  producto_id     INT UNSIGNED NULL,
  titulo          VARCHAR(160) NOT NULL,
  descripcion_diseno TEXT NULL,
  referencias_url VARCHAR(255) NULL,
  sabor           VARCHAR(120) NULL,
  tipo_pastel     VARCHAR(120) NULL,
  tamano          VARCHAR(120) NULL,
  relleno         VARCHAR(120) NULL,
  texto_pastel    VARCHAR(255) NULL,
  porciones       INT UNSIGNED NULL,
  fecha_entrega   DATETIME NOT NULL,
  estado          ENUM('recibido','confirmado','en_preparacion','listo','entregado','cancelado')
                  NOT NULL DEFAULT 'recibido',
  observaciones   TEXT NULL,
  total           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  anticipo        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  saldo           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  recordatorio_enviado TINYINT(1) NOT NULL DEFAULT 0,
  creado_en       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_encargos_folio (folio),
  KEY idx_encargos_pasteleria (pasteleria_id),
  KEY idx_encargos_cliente (cliente_id),
  KEY idx_encargos_estado (estado),
  KEY idx_encargos_fecha (fecha_entrega),
  CONSTRAINT fk_encargos_cliente FOREIGN KEY (cliente_id)
    REFERENCES usuarios (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_encargos_pasteleria FOREIGN KEY (pasteleria_id)
    REFERENCES pastelerias (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_encargos_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_encargos_calificacion CHECK (anticipo >= 0 AND total >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 14. RESENAS / CALIFICACIONES
-- =====================================================================
CREATE TABLE resenas (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  pasteleria_id INT UNSIGNED NOT NULL,
  autor_id      INT UNSIGNED NOT NULL,
  destinatario_id INT UNSIGNED NULL,
  pedido_id     INT UNSIGNED NULL,
  encargo_id    INT UNSIGNED NULL,
  tipo          ENUM('cliente_a_pasteleria','vendedor_a_cliente') NOT NULL DEFAULT 'cliente_a_pasteleria',
  calificacion  TINYINT UNSIGNED NOT NULL,
  comentario    VARCHAR(600) NULL,
  estado        ENUM('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  verificada    TINYINT(1) NOT NULL DEFAULT 0,
  respuesta_vendedor VARCHAR(600) NULL,
  moderada_por  INT UNSIGNED NULL,
  moderada_en   DATETIME NULL,
  creado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_resena_pedido_autor (pedido_id, autor_id),
  KEY idx_resenas_pasteleria (pasteleria_id),
  KEY idx_resenas_autor (autor_id),
  KEY idx_resenas_estado (estado),
  CONSTRAINT fk_resenas_pasteleria FOREIGN KEY (pasteleria_id)
    REFERENCES pastelerias (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_resenas_autor FOREIGN KEY (autor_id)
    REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_resenas_destinatario FOREIGN KEY (destinatario_id)
    REFERENCES usuarios (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_resenas_pedido FOREIGN KEY (pedido_id)
    REFERENCES pedidos (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_resenas_encargo FOREIGN KEY (encargo_id)
    REFERENCES encargos (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_resenas_calificacion CHECK (calificacion BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 15. NOTIFICACIONES (app + correo, con programacion desde el backend)
-- =====================================================================
CREATE TABLE notificaciones (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id     INT UNSIGNED NOT NULL,
  tipo           VARCHAR(40) NOT NULL,
  titulo         VARCHAR(160) NOT NULL,
  mensaje        TEXT NULL,
  canal          ENUM('app','email') NOT NULL DEFAULT 'app',
  pedido_id      INT UNSIGNED NULL,
  encargo_id     INT UNSIGNED NULL,
  programada_para DATETIME NULL,
  enviada_en     DATETIME NULL,
  leida          TINYINT(1) NOT NULL DEFAULT 0,
  creado_en      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_usuario (usuario_id),
  KEY idx_notif_pendientes (enviada_en, programada_para),
  KEY idx_notif_pedido (pedido_id),
  KEY idx_notif_encargo (encargo_id),
  CONSTRAINT fk_notif_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notif_pedido FOREIGN KEY (pedido_id)
    REFERENCES pedidos (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notif_encargo FOREIGN KEY (encargo_id)
    REFERENCES encargos (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- 16. MENSAJES DE CONTACTO (formulario del pie de pagina)
-- =====================================================================
CREATE TABLE mensajes_contacto (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre     VARCHAR(120) NOT NULL,
  email      VARCHAR(160) NOT NULL,
  asunto     VARCHAR(160) NULL,
  mensaje    TEXT NOT NULL,
  atendido   TINYINT(1) NOT NULL DEFAULT 0,
  creado_en  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_contacto_atendido (atendido)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- ==============  DATOS DE PRUEBA [DEMO]  =============================
-- =====================================================================
-- Hash bcrypt de la contrasena "Demo1234!" (10 rondas)
-- =====================================================================

INSERT INTO usuarios
  (id, nombre, email, password_hash, telefono, rol, estado, municipio, estado_geo, lat, lng) VALUES
  (1, '[DEMO] Administracion',   'admin@cakestore.demo',     '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000001', 'admin',    'activo', 'Ciudad de Mexico', 'Ciudad de Mexico', 19.4326080, -99.1332090),
  (2, '[DEMO] Lucia Ramirez',    'vendedor1@cakestore.demo', '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000002', 'vendedor', 'activo', 'Ciudad de Mexico', 'Ciudad de Mexico', 19.4468000, -99.1420000),
  (3, '[DEMO] Mateo Hernandez',  'vendedor2@cakestore.demo', '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000003', 'vendedor', 'activo', 'Ciudad de Mexico', 'Ciudad de Mexico', 19.4326000, -99.1332000),
  (4, '[DEMO] Camila Torres',    'vendedor3@cakestore.demo', '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000004', 'vendedor', 'activo', 'Coyoacan',         'Ciudad de Mexico', 19.3467000, -99.1618000),
  (5, '[DEMO] Diego Salinas',    'vendedor4@cakestore.demo', '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000005', 'vendedor', 'activo', 'Guadalajara',      'Jalisco',          20.6767000, -103.3475000),
  (6, '[DEMO] Valeria Nunez',    'vendedor5@cakestore.demo', '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000006', 'vendedor', 'activo', 'Monterrey',        'Nuevo Leon',       25.6866000, -100.3161000),
  (7, '[DEMO] Ivan Morales',     'vendedor6@cakestore.demo', '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000007', 'vendedor', 'activo', 'Puebla',           'Puebla',           19.0414000, -98.2063000),
  (8, '[DEMO] Sofia Delgado',    'vendedor7@cakestore.demo', '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000008', 'vendedor', 'activo', 'Ciudad de Mexico', 'Ciudad de Mexico', 19.3900000, -99.1700000),
  (9, '[DEMO] Ana Lopez',        'cliente1@cakestore.demo',  '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000009', 'cliente',  'activo', 'Ciudad de Mexico', 'Ciudad de Mexico', 19.4200000, -99.1500000),
  (10,'[DEMO] Bruno Castro',     'cliente2@cakestore.demo',  '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000010', 'cliente',  'activo', 'Guadalajara',      'Jalisco',          20.6700000, -103.3400000),
  (11,'[DEMO] Carla Mendez',     'cliente3@cakestore.demo',  '$2a$10$6lSFDUn1vSHX9ARI0D3MzOAimBVeqnMnWtRP7iHE49R40pEA2z2kW', '5550000011', 'cliente',  'activo', 'Monterrey',        'Nuevo Leon',       25.6800000, -100.3100000);

INSERT INTO pastelerias
  (id, usuario_id, nombre, slug, descripcion, tipo, telefono, whatsapp, email,
   calle, numero, colonia, municipio, estado_geo, codigo_postal,
   lat, lng, logo_url, portada_url, estado, calificacion_promedio, total_resenas,
   tiempo_preparacion_min, envio_base, acepta_encargos, aprobada_en) VALUES
  (1, 2, '[DEMO] Pasteleria Ejemplo Norte', 'demo-pasteleria-ejemplo-norte',
   'Registro de prueba. Pasteleria independiente de barrio dedicada a pasteles artesanales por encargo.',
   'independiente', '5551000001', '5551000001', 'norte@cakestore.demo',
   'Av. Ejemplo', '123', 'Colonia Ejemplo', 'Ciudad de Mexico', 'Ciudad de Mexico', '07000',
   19.4468000, -99.1420000, '/media/logos/logo-1.svg', '/media/portadas/portada-1.svg',
   'aprobada', 5.00, 1, 90, 60.00, 1, '2026-01-15 10:00:00'),
  (2, 3, '[DEMO] Panaderia Ejemplo Centro', 'demo-panaderia-ejemplo-centro',
   'Registro de prueba. Panaderia y pasteleria comercial con sucursal en el centro.',
   'comercial', '5551000002', '5551000002', 'centro@cakestore.demo',
   'Calle Ejemplo', '45', 'Centro', 'Ciudad de Mexico', 'Ciudad de Mexico', '06000',
   19.4326000, -99.1332000, '/media/logos/logo-2.svg', '/media/portadas/portada-2.svg',
   'aprobada', 4.00, 1, 60, 45.00, 1, '2026-01-18 12:30:00'),
  (3, 4, '[DEMO] Reposteria Ejemplo Sur', 'demo-reposteria-ejemplo-sur',
   'Registro de prueba. Reposteria artesanal especializada en postres y tartas.',
   'independiente', '5551000003', '5551000003', 'sur@cakestore.demo',
   'Av. Ejemplo Sur', '890', 'Colonia Ejemplo Sur', 'Coyoacan', 'Ciudad de Mexico', '04000',
   19.3467000, -99.1618000, '/media/logos/logo-3.svg', '/media/portadas/portada-3.svg',
   'aprobada', 0.00, 0, 120, 70.00, 1, '2026-02-02 09:15:00'),
  (4, 5, '[DEMO] Pasteleria Ejemplo Occidente', 'demo-pasteleria-ejemplo-occidente',
   'Registro de prueba. Pasteleria comercial con servicio a domicilio.',
   'comercial', '5551000004', '5551000004', 'occidente@cakestore.demo',
   'Av. Ejemplo Poniente', '1502', 'Colonia Ejemplo Poniente', 'Guadalajara', 'Jalisco', '44100',
   20.6767000, -103.3475000, '/media/logos/logo-1.svg', '/media/portadas/portada-4.svg',
   'aprobada', 0.00, 0, 75, 55.00, 1, '2026-02-10 11:45:00'),
  (5, 6, '[DEMO] Reposteria Ejemplo Noreste', 'demo-reposteria-ejemplo-noreste',
   'Registro de prueba. Reposteria independiente con recetas de la region noreste.',
   'independiente', '5551000005', '5551000005', 'noreste@cakestore.demo',
   'Calle Ejemplo Noreste', '77', 'Colonia Ejemplo Noreste', 'Monterrey', 'Nuevo Leon', '64000',
   25.6866000, -100.3161000, '/media/logos/logo-3.svg', '/media/portadas/portada-5.svg',
   'aprobada', 0.00, 0, 100, 65.00, 1, '2026-02-20 16:00:00'),
  (6, 7, '[DEMO] Pasteleria Ejemplo Pendiente A', 'demo-pasteleria-ejemplo-pendiente-a',
   'Registro de prueba pendiente de aprobacion por el administrador.',
   'independiente', '5551000006', '5551000006', 'pendientea@cakestore.demo',
   'Av. Ejemplo Puebla', '210', 'Colonia Ejemplo Puebla', 'Puebla', 'Puebla', '72000',
   19.0414000, -98.2063000, '/media/logos/logo-2.svg', '/media/portadas/portada-2.svg',
   'pendiente', 0.00, 0, 90, 50.00, 1, NULL),
  (7, 8, '[DEMO] Pasteleria Ejemplo Pendiente B', 'demo-pasteleria-ejemplo-pendiente-b',
   'Registro de prueba pendiente de aprobacion por el administrador.',
   'independiente', '5551000007', '5551000007', 'pendienteb@cakestore.demo',
   'Calle Ejemplo B', '31', 'Colonia Ejemplo B', 'Ciudad de Mexico', 'Ciudad de Mexico', '06700',
   19.3900000, -99.1700000, '/media/logos/logo-1.svg', '/media/portadas/portada-1.svg',
   'pendiente', 0.00, 0, 60, 40.00, 0, NULL);

-- Horarios (0=domingo ... 6=sabado) para las pastelerias aprobadas
INSERT INTO horarios_pasteleria (pasteleria_id, dia_semana, abre, cierra, cerrado) VALUES
  (1,0,'11:00:00','18:00:00',0),(1,1,'10:00:00','20:00:00',0),(1,2,'10:00:00','20:00:00',0),
  (1,3,'10:00:00','20:00:00',0),(1,4,'10:00:00','20:00:00',0),(1,5,'10:00:00','21:00:00',0),(1,6,'10:00:00','21:00:00',0),
  (2,0,'10:00:00','16:00:00',0),(2,1,'08:00:00','21:00:00',0),(2,2,'08:00:00','21:00:00',0),
  (2,3,'08:00:00','21:00:00',0),(2,4,'08:00:00','21:00:00',0),(2,5,'08:00:00','22:00:00',0),(2,6,'08:00:00','22:00:00',0),
  (3,0,'00:00:00','00:00:00',1),(3,1,'11:00:00','19:30:00',0),(3,2,'11:00:00','19:30:00',0),
  (3,3,'11:00:00','19:30:00',0),(3,4,'11:00:00','19:30:00',0),(3,5,'11:00:00','20:00:00',0),(3,6,'11:00:00','20:00:00',0),
  (4,0,'09:00:00','15:00:00',0),(4,1,'09:00:00','20:00:00',0),(4,2,'09:00:00','20:00:00',0),
  (4,3,'09:00:00','20:00:00',0),(4,4,'09:00:00','20:00:00',0),(4,5,'09:00:00','21:00:00',0),(4,6,'09:00:00','21:00:00',0),
  (5,0,'12:00:00','18:00:00',0),(5,1,'10:30:00','20:00:00',0),(5,2,'10:30:00','20:00:00',0),
  (5,3,'10:30:00','20:00:00',0),(5,4,'10:30:00','20:00:00',0),(5,5,'10:30:00','21:30:00',0),(5,6,'10:30:00','21:30:00',0);

INSERT INTO categorias (id, nombre, slug, descripcion, imagen_url, icono, orden) VALUES
  (1,'Pasteles','pasteles','Pasteles completos para celebraciones','/media/categorias/pasteles.svg','cake',1),
  (2,'Cupcakes','cupcakes','Cupcakes y panques individuales','/media/categorias/cupcakes.svg','cupcake',2),
  (3,'Postres y tartas','postres-y-tartas','Tartas, cheesecakes y postres','/media/categorias/postres.svg','tart',3),
  (4,'Panaderia','panaderia','Pan dulce y bolleria','/media/categorias/panaderia.svg','bread',4),
  (5,'Galletas','galletas','Galletas y bocadillos dulces','/media/categorias/galletas.svg','cookie',5),
  (6,'Bebidas','bebidas','Bebidas calientes para acompanar','/media/categorias/bebidas.svg','drink',6);

INSERT INTO alergenos (id, nombre, slug, icono, descripcion) VALUES
  (1,'Gluten','gluten','wheat','Presente en harinas de trigo y derivados'),
  (2,'Lacteos','lacteos','milk','Leche, crema, mantequilla y quesos'),
  (3,'Huevo','huevo','egg','Huevo entero y claras'),
  (4,'Frutos secos','frutos-secos','nut','Nuez, almendra y similares'),
  (5,'Soya','soya','soy','Lecitina de soya en chocolates'),
  (6,'Mani','mani','peanut','Cacahuate y derivados'),
  (7,'Sesamo','sesamo','sesame','Ajonjoli y derivados'),
  (8,'Sulfitos','sulfitos','sulfite','Conservadores en frutas procesadas');

INSERT INTO ingredientes (id, nombre, slug, alergeno_id, descripcion) VALUES
  (1,'Harina de trigo','harina-de-trigo',1,'Harina de trigo refinada'),
  (2,'Mantequilla','mantequilla',2,'Mantequilla de leche de vaca'),
  (3,'Leche entera','leche-entera',2,NULL),
  (4,'Crema para batir','crema-para-batir',2,NULL),
  (5,'Huevo','huevo',3,NULL),
  (6,'Chocolate amargo','chocolate-amargo',5,'Contiene lecitina de soya'),
  (7,'Nuez pecana','nuez-pecana',4,NULL),
  (8,'Almendra molida','almendra-molida',4,NULL),
  (9,'Fresa natural','fresa-natural',NULL,NULL),
  (10,'Vainilla','vainilla',NULL,'Extracto natural de vainilla'),
  (11,'Azucar','azucar',NULL,NULL),
  (12,'Mermelada de fresa','mermelada-de-fresa',8,'Contiene sulfitos'),
  (13,'Pasta de almendra','pasta-de-almendra',4,NULL),
  (14,'Ajonjoli','ajonjoli',7,NULL),
  (15,'Cacahuate','cacahuate',6,NULL),
  (16,'Cacao en polvo','cacao-en-polvo',NULL,NULL),
  (17,'Queso crema','queso-crema',2,NULL),
  (18,'Limon','limon',NULL,NULL),
  (19,'Cafe espresso','cafe-espresso',NULL,NULL),
  (20,'Colorante vegetal','colorante-vegetal',NULL,NULL);

-- Productos de prueba (precios en pesos mexicanos, ilustrativos)
INSERT INTO productos
  (id, pasteleria_id, categoria_id, nombre, slug, descripcion, precio, precio_oferta, tamano, porciones,
   imagen_url, estado, es_destacado, disponible_hoy) VALUES
  (1,1,1,'Pastel de chocolate artesanal','pastel-de-chocolate-artesanal',
   'Bizcocho de chocolate con relleno de ganache y cubierta de crema.',590.00,NULL,'20 cm','12 porciones',
   '/media/productos/pastel-chocolate.svg','publicado',1,1),
  (2,1,3,'Cheesecake de fresa','cheesecake-de-fresa',
   'Base de galleta, relleno cremoso y cobertura de fresa natural.',420.00,NULL,'22 cm','10 porciones',
   '/media/productos/cheesecake.svg','publicado',1,1),
  (3,1,2,'Cupcakes de vainilla (6 piezas)','cupcakes-de-vainilla-6',
   'Panque de vainilla con betun de mantequilla.',180.00,NULL,'6 piezas','6 porciones',
   '/media/productos/cupcakes.svg','publicado',0,1),
  (4,1,5,'Galletas de nuez (250 g)','galletas-de-nuez-250g',
   'Galletas horneadas con nuez pecana.',150.00,NULL,'Bolsa 250 g','-',
   '/media/productos/galletas.svg','publicado',0,1),
  (5,2,1,'Pastel tres leches','pastel-tres-leches',
   'Bizcocho clasico banado en tres leches.',480.00,NULL,'25 cm','15 porciones',
   '/media/productos/pastel-tres-leches.svg','publicado',1,1),
  (6,2,3,'Tarta de limon','tarta-de-limon',
   'Tarta con crema de limon y merengue.',390.00,NULL,'24 cm','12 porciones',
   '/media/productos/tarta-limon.svg','publicado',0,1),
  (7,2,2,'Cupcakes de chocolate (12 piezas)','cupcakes-de-chocolate-12',
   'Cupcakes de chocolate con betun de cacao.',320.00,NULL,'12 piezas','12 porciones',
   '/media/productos/cupcakes.svg','publicado',0,1),
  (8,2,4,'Conchas tradicionales (6 piezas)','conchas-tradicionales-6',
   'Pan dulce tradicional con cubierta de azucar.',90.00,NULL,'6 piezas','-',
   '/media/productos/panaderia.svg','publicado',0,1),
  (9,3,1,'Pastel de zanahoria con nuez','pastel-de-zanahoria-con-nuez',
   'Pastel humedo de zanahoria con nuez y queso crema.',520.00,NULL,'22 cm','12 porciones',
   '/media/productos/pastel-zanahoria.svg','publicado',1,1),
  (10,3,3,'Brownies (9 piezas)','brownies-9-piezas',
   'Brownies densos de chocolate amargo.',210.00,NULL,'9 piezas','9 porciones',
   '/media/productos/brownies.svg','publicado',0,1),
  (11,3,5,'Alfajor de cacao (6 piezas)','alfajor-de-cacao-6',
   'Galletas de cacao rellenas de dulce de leche.',165.00,NULL,'6 piezas','-',
   '/media/productos/galletas.svg','publicado',0,1),
  (12,3,6,'Cafe de olla (1 litro)','cafe-de-olla-1l',
   'Cafe de olla preparado con canela y piloncillo.',95.00,NULL,'1 litro','-',
   '/media/productos/bebidas.svg','publicado',0,1),
  (13,4,1,'Pastel de vainilla con buttercream','pastel-de-vainilla-con-buttercream',
   'Pastel de vainilla con betun de mantequilla y decoracion simple.',640.00,NULL,'30 cm','20 porciones',
   '/media/productos/pastel-vainilla.svg','publicado',1,1),
  (14,4,3,'Pay de queso','pay-de-queso',
   'Pay cremoso de queso sobre base de galleta.',430.00,NULL,'24 cm','12 porciones',
   '/media/productos/pay-queso.svg','publicado',0,1),
  (15,4,4,'Muffins de arandano (6 piezas)','muffins-de-arandano-6',
   'Muffins esponjosos con arandano.',195.00,NULL,'6 piezas','6 porciones',
   '/media/productos/panaderia.svg','publicado',0,1),
  (16,4,6,'Chocolate caliente (1 litro)','chocolate-caliente-1l',
   'Chocolate caliente espeso preparado con cacao.',110.00,NULL,'1 litro','-',
   '/media/productos/bebidas.svg','publicado',0,1),
  (17,5,1,'Pastel de almendra y frambuesa','pastel-de-almendra-y-frambuesa',
   'Pastel de pasta de almendra relleno de frambuesa.',710.00,NULL,'24 cm','14 porciones',
   '/media/productos/pastel-almendra.svg','publicado',1,1),
  (18,5,2,'Cupcakes red velvet (6 piezas)','cupcakes-red-velvet-6',
   'Cupcakes red velvet con queso crema.',240.00,NULL,'6 piezas','6 porciones',
   '/media/productos/cupcakes.svg','publicado',0,1),
  (19,5,4,'Pan de elote','pan-de-elote',
   'Pan de elote tradicional horneado.',130.00,NULL,'1 pieza','-',
   '/media/productos/panaderia.svg','publicado',0,1),
  (20,5,5,'Galletas de ajonjoli (200 g)','galletas-de-ajonjoli-200g',
   'Galletas crujientes con ajonjoli.',140.00,NULL,'Bolsa 200 g','-',
   '/media/productos/galletas.svg','publicado',0,1);

INSERT INTO producto_ingredientes (producto_id, ingrediente_id) VALUES
  (1,1),(1,2),(1,5),(1,6),(1,11),(1,16),
  (2,1),(2,2),(2,4),(2,9),(2,11),
  (3,1),(3,2),(3,5),(3,10),(3,11),
  (4,1),(4,2),(4,7),(4,11),
  (5,1),(5,3),(5,4),(5,5),(5,11),
  (6,1),(6,2),(6,5),(6,18),(6,11),
  (7,1),(7,5),(7,6),(7,11),
  (8,1),(8,2),(8,3),(8,11),
  (9,1),(9,5),(9,7),(9,11),(9,17),
  (10,1),(10,5),(10,6),(10,11),
  (11,1),(11,5),(11,16),(11,11),
  (12,19),(12,11),
  (13,1),(13,2),(13,5),(13,10),(13,11),
  (14,1),(14,2),(14,5),(14,17),(14,11),
  (15,1),(15,2),(15,3),(15,5),(15,11),
  (16,3),(16,16),(16,11),
  (17,1),(17,5),(17,8),(17,13),(17,11),
  (18,1),(18,2),(18,5),(18,11),(18,17),(18,20),
  (19,1),(19,3),(19,5),(19,11),
  (20,1),(20,11),(20,14);

INSERT INTO producto_alergenos (producto_id, alergeno_id) VALUES
  (1,1),(1,2),(1,3),(1,5),
  (2,1),(2,2),(2,3),
  (3,1),(3,2),(3,3),
  (4,1),(4,2),(4,4),
  (5,1),(5,2),(5,3),
  (6,1),(6,2),(6,3),
  (7,1),(7,2),(7,3),(7,5),
  (8,1),(8,2),(8,3),
  (9,1),(9,2),(9,3),(9,4),
  (10,1),(10,2),(10,3),(10,5),
  (11,1),(11,2),(11,3),
  (13,1),(13,2),(13,3),
  (14,1),(14,2),(14,3),
  (15,1),(15,2),(15,3),
  (16,2),
  (17,1),(17,2),(17,3),(17,4),
  (18,1),(18,2),(18,3),
  (19,1),(19,2),(19,3),
  (20,1),(20,2),(20,3),(20,7);

-- Inventario (algunos productos con existencias bajas o en cero para probar los estados)
INSERT INTO inventario (producto_id, existencias, minimo_alerta) VALUES
  (1,6,3),(2,4,3),(3,12,4),(4,20,5),
  (5,8,3),(6,5,3),(7,10,4),(8,25,6),
  (9,2,3),(10,15,4),(11,18,5),(12,30,5),
  (13,7,3),(14,6,3),(15,14,4),(16,22,5),
  (17,0,3),(18,9,4),(19,11,4),(20,16,5);

-- Pedidos de prueba
INSERT INTO pedidos
  (id, folio, cliente_id, pasteleria_id, estado, tipo_entrega, subtotal, costo_envio, total,
   direccion_entrega, fecha_entrega, metodo_pago, nota_cliente, recordatorio_enviado, creado_en) VALUES
  (1,'  CS-2026-0001',9,1,'entregado','domicilio',770.00,60.00,830.00,
   'Calle Falsa 100, Ciudad de Mexico','2026-03-02 17:00:00','efectivo','Sin dedicatoria especial',1,'2026-02-27 10:12:00'),
  (2,'CS-2026-0002',10,2,'en_preparacion','recoger',480.00,0.00,480.00,
   NULL,'2026-03-06 13:00:00','transferencia',NULL,0,'2026-03-04 09:30:00'),
  (3,'CS-2026-0003',11,3,'confirmado','domicilio',730.00,70.00,800.00,
   'Av. Falsa 250, Monterrey','2026-03-07 18:30:00','efectivo',NULL,0,'2026-03-05 16:05:00'),
  (4,'CS-2026-0004',9,1,'pendiente','recoger',420.00,0.00,420.00,
   NULL,'2026-03-08 12:00:00','efectivo','Favor de confirmar por correo',0,'2026-03-06 08:00:00'),
  (5,'CS-2026-0005',10,4,'listo','domicilio',835.00,55.00,890.00,
   'Calle Falsa 900, Guadalajara','2026-03-06 19:00:00','tarjeta',NULL,0,'2026-03-05 11:20:00'),
  (6,'CS-2026-0006',11,3,'entregado','recoger',210.00,0.00,210.00,
   NULL,'2026-02-28 15:00:00','efectivo',NULL,1,'2026-02-26 12:40:00');

INSERT INTO pedido_detalles
  (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad, subtotal) VALUES
  (1,1,'Pastel de chocolate artesanal',590.00,1,590.00),
  (1,3,'Cupcakes de vainilla (6 piezas)',180.00,1,180.00),
  (2,5,'Pastel tres leches',480.00,1,480.00),
  (3,9,'Pastel de zanahoria con nuez',520.00,1,520.00),
  (3,10,'Brownies (9 piezas)',210.00,1,210.00),
  (4,2,'Cheesecake de fresa',420.00,1,420.00),
  (5,13,'Pastel de vainilla con buttercream',640.00,1,640.00),
  (5,15,'Muffins de arandano (6 piezas)',195.00,1,195.00),
  (6,10,'Brownies (9 piezas)',210.00,1,210.00);

-- Encargos especiales de prueba
INSERT INTO encargos
  (id, folio, cliente_id, pasteleria_id, cliente_nombre, cliente_email, cliente_telefono, producto_id,
   titulo, descripcion_diseno, sabor, porciones, fecha_entrega, estado, observaciones,
   total, anticipo, saldo, recordatorio_enviado) VALUES
  (1,'ENC-2026-0001',9,1,'[DEMO] Ana Lopez','cliente1@cakestore.demo','5550000009',1,
   'Pastel de cumpleanos tematico','Diseno con decoracion sencilla en tonos rosa y marfil.','Chocolate',12,
   '2026-03-20 17:00:00','recibido','Cliente solicita entrega antes de las 6 pm.',
   1200.00,500.00,700.00,0),
  (2,'ENC-2026-0002',10,5,'[DEMO] Bruno Castro','cliente2@cakestore.demo','5550000010',17,
   'Pastel de bodas de tres pisos','Diseno elegante con detalles florales en blanco.',
   'Almendra y frambuesa',40,'2026-04-05 13:00:00','confirmado','Requiere prueba previa de sabor.',
   4500.00,1500.00,3000.00,0),
  (3,'ENC-2026-0003',11,2,'[DEMO] Carla Mendez','cliente3@cakestore.demo','5550000011',7,
   'Cupcakes para evento corporativo','Cubierta lisa en colores institucionales.',
   'Chocolate',48,'2026-03-15 09:00:00','en_preparacion','Entrega en oficina.',
   2200.00,1100.00,1100.00,0);

-- Resenas de prueba (solo las que tienen pedido entregado son verificables)
INSERT INTO resenas
  (id, pasteleria_id, autor_id, destinatario_id, pedido_id, tipo, calificacion, comentario,
   estado, verificada, moderada_por, moderada_en, creado_en) VALUES
  (1,1,9,2,1,'cliente_a_pasteleria',5,
   '[DEMO] Comentario de prueba: el pastel llego en buen estado y con buen sabor.',
   'aprobada',1,1,'2026-03-03 10:00:00','2026-03-02 20:15:00'),
  (2,2,10,3,2,'cliente_a_pasteleria',4,
   '[DEMO] Comentario de prueba: buen servicio, la entrega fue puntual.',
   'aprobada',1,1,'2026-03-06 11:00:00','2026-03-06 10:30:00'),
  (3,3,11,4,6,'cliente_a_pasteleria',5,
   '[DEMO] Comentario de prueba pendiente de moderacion.',
   'pendiente',1,NULL,NULL,'2026-02-28 18:00:00'),
  (4,1,2,9,1,'vendedor_a_cliente',5,
   '[DEMO] Comentario de prueba: cliente puntual y respetuoso.',
   'aprobada',1,1,'2026-03-03 10:05:00','2026-03-03 09:00:00');

-- Notificaciones de prueba (una programada para que el backend la envie por correo)
INSERT INTO notificaciones
  (usuario_id, tipo, titulo, mensaje, canal, pedido_id, encargo_id,
   programada_para, enviada_en, leida) VALUES
  (9,'pedido_confirmado','Tu pedido CS-2026-0001 fue confirmado',
   'Te confirmamos que tu pedido fue aceptado por la pasteleria.','app',1,NULL,
   NULL,'2026-02-27 10:20:00',1),
  (9,'recordatorio_encargo','Recordatorio: tu encargo ENC-2026-0001',
   'Tu encargo especial esta programado para el 20 de marzo de 2026 a las 17:00.',
   'email',NULL,1,'2026-03-19 17:00:00',NULL,0),
  (10,'pedido_estado','Tu pedido CS-2026-0005 esta listo',
   'Tu pedido esta listo para entrega.','app',5,NULL,NULL,NULL,0);

-- =====================================================================
-- Usuario de aplicacion con privilegios minimos (no se expone nunca
-- en el frontend; la API lo lee desde el archivo .env del backend).
-- =====================================================================
CREATE USER IF NOT EXISTS 'cake_store_app'@'localhost' IDENTIFIED BY 'cake_store_app_pw_2026';
CREATE USER IF NOT EXISTS 'cake_store_app'@'127.0.0.1' IDENTIFIED BY 'cake_store_app_pw_2026';
GRANT SELECT, INSERT, UPDATE, DELETE ON cake_store.* TO 'cake_store_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON cake_store.* TO 'cake_store_app'@'127.0.0.1';
FLUSH PRIVILEGES;

-- Fin del script. Utilice phpMyAdmin > Importar > database.sql
