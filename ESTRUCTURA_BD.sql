-- CakeStore: DDL de tablas, indices y relaciones, derivado de database.sql.
-- No incluye INSERT ni datos de demostracion. No elimina ni recrea la base.
USE cake_store;
SET NAMES utf8mb4;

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
CREATE TABLE alergenos (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(80)  NOT NULL,
  slug        VARCHAR(100) NOT NULL,
  icono       VARCHAR(50)  NULL,
  descripcion VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_alergenos_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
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
