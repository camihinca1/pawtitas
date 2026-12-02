-- ==========================================
-- 1. CREACIÓN DE TABLAS
-- ==========================================

-- Tabla usuario
CREATE TABLE usuario (
    id_usuario SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    apellido VARCHAR(50) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    clave VARCHAR(255) NOT NULL,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Tabla cliente
CREATE TABLE cliente (
    id_usuario INTEGER PRIMARY KEY,
    telefono VARCHAR(20) NOT NULL,
    ciudad VARCHAR(80) NOT NULL,
    via VARCHAR(100) NOT NULL,
    numero VARCHAR(30) NOT NULL,

    FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario)
);

-- Tabla administrador
CREATE TABLE administrador (
    id_usuario INTEGER PRIMARY KEY,

    FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario)
);

-- Tabla categoria
CREATE TABLE categoria (
    id_categoria SERIAL PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE
);

-- Tabla mascota
CREATE TABLE mascota (
    id_mascota SERIAL PRIMARY KEY,
    tipo VARCHAR(30) NOT NULL UNIQUE,

    CHECK (tipo IN ('Perro', 'Gato'))
);

-- Tabla producto
CREATE TABLE producto (
    id_producto SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT NOT NULL,
    especificaciones TEXT NOT NULL,
    precio NUMERIC(12,2) NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    stock_minimo INTEGER NOT NULL,
    imagen_url TEXT NOT NULL,
    fecha_vencimiento DATE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_categoria INTEGER NOT NULL,

    FOREIGN KEY (id_categoria)
        REFERENCES categoria(id_categoria),

    CHECK (precio > 0),
    CHECK (stock >= 0),
    CHECK (stock_minimo >= 0)
);

-- Tabla pedido
CREATE TABLE pedido (
    id_pedido SERIAL PRIMARY KEY,
    fecha_pedido TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_cliente INTEGER NOT NULL,

    FOREIGN KEY (id_cliente)
        REFERENCES cliente(id_usuario)
);

-- Tabla contener (relación N:N)
CREATE TABLE contener (
    id_pedido INTEGER NOT NULL,
    id_producto INTEGER NOT NULL,
    cantidad INTEGER NOT NULL,
    precio_unitario NUMERIC(12,2) NOT NULL,

    PRIMARY KEY (id_pedido, id_producto),

    FOREIGN KEY (id_pedido)
        REFERENCES pedido(id_pedido),

    FOREIGN KEY (id_producto)
        REFERENCES producto(id_producto),

    CHECK (cantidad > 0),
    CHECK (precio_unitario > 0)
);

-- Tabla servir (relación N:N)
CREATE TABLE servir (
    id_producto INTEGER NOT NULL,
    id_mascota INTEGER NOT NULL,

    PRIMARY KEY (id_producto, id_mascota),

    FOREIGN KEY (id_producto)
        REFERENCES producto(id_producto),

    FOREIGN KEY (id_mascota)
        REFERENCES mascota(id_mascota)
);

-- ==========================================
-- 2. INSERCIÓN DE DATOS INICIALES
-- ==========================================

-- Categorías
INSERT INTO categoria (nombre)
VALUES
    ('Alimentación'),
    ('Juguetes'),
    ('Higiene y cuidado'),
    ('Accesorios'),
    ('Camas y descanso'),
    ('Comederos y bebederos');

-- Tipos de mascotas
INSERT INTO mascota (tipo)
VALUES
    ('Perro'),
    ('Gato');

-- ==========================================
-- 3. INSERCIÓN DE PRODUCTOS DE PRUEBA
-- ==========================================

INSERT INTO producto (
    nombre, descripcion, especificaciones,
    precio, stock, stock_minimo,
    imagen_url, fecha_vencimiento, id_categoria
)
VALUES
(
    'Pelota de goma',
    'Juguete resistente para perros',
    'Material: goma. Diámetro: 7 cm',
    15000, 20, 5,
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRyH1nKh1tG94ABbVbA48lsoW0Z3snEndm8D4dDZcnnsw&s=10',
    NULL, 2
),
(
    'Rascador para gatos',
    'Rascador para el entretenimiento del gato',
    'Material: sisal. Altura: 40 cm',
    45000, 10, 2,
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSRLDGydj-YzAcV_BUOY2fDqADevX5er5Gi2QZ88L7vUw&s=10',
    NULL, 2
),
(
    'Comedero de acero',
    'Comedero para perros y gatos',
    'Material: acero inoxidable. Capacidad: 500 ml',
    25000, 15, 4,
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSTmrzHNZxcqwEyjKMWkzDaIWvbWrwtwkRukahQR3YwfA&s=10',
    NULL, 6
);

-- Asociación de productos con mascotas
INSERT INTO servir (id_producto, id_mascota)
VALUES
    (1, 1),
    (2, 2),
    (3, 1),
    (3, 2);

-- ==========================================
-- 4. CONSULTAS DE VERIFICACIÓN
-- ==========================================

-- Consultar tablas creadas
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- Consultar categorías
SELECT * FROM categoria;

-- Consultar mascotas
SELECT * FROM mascota;

-- Consultar productos
SELECT * FROM producto;

-- Consultar productos con categorías y mascotas
SELECT
    p.nombre AS producto,
    c.nombre AS categoria,
    m.tipo AS mascota,
    p.precio,
    p.stock
FROM producto p
JOIN categoria c ON p.id_categoria = c.id_categoria
JOIN servir s ON p.id_producto = s.id_producto
JOIN mascota m ON s.id_mascota = m.id_mascota;