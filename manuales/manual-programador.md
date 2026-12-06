# Manual del Programador (Técnico) — Pawtitas

> Documento técnico del proyecto **Pawtitas** (tienda virtual de productos para mascotas, con control de productos perecederos mediante fecha de vencimiento).
>
> - Repositorio: `camihinca1/pawtitas`
> - URL pública: <https://pawtitas.onrender.com/frontend/views/index.html>
> - Versión del documento: 1.0

---

## 1. Descripción General del Sistema

### 1.1 Objetivo de la tienda virtual de perecederos

Pawtitas es una tienda virtual orientada a la venta de productos para mascotas (perros y gatos): alimentación, juguetes, higiene y cuidado, accesorios, camas y descanso, y comederos y bebederos. Dentro del catálogo existen **productos perecederos** (por ejemplo alimentos y snacks), por lo que cada producto puede registrar su **fecha de vencimiento** y su inventario se controla con **stock actual** y **stock mínimo**.

Objetivos funcionales:

- Permitir que el cliente final se registre, inicie sesión, explore el catálogo, filtre productos, gestione un carrito y registre pedidos.
- Permitir que el administrador gestione el inventario (crear, editar, eliminar/desactivar productos), registre fechas de vencimiento de perecederos y revise los pedidos de los clientes.
- Descontar automáticamente el stock al confirmar un pedido y mostrar alertas cuando el stock cae por debajo del mínimo.
- Mantener separadas las responsabilidades mediante el patrón **MVC** y el patrón **DAO**.

### 1.2 Stack tecnológico utilizado

| Capa | Tecnología |
|------|------------|
| Frontend (cliente) | HTML5 semántico, CSS3 y JavaScript (Vanilla, sin frameworks ni build). Comunicación con el servidor mediante `fetch`. |
| Backend (servidor) | PHP 8.3 sobre Apache (`php:8.3-apache`), arquitectura MVC + DAO. |
| Base de datos | PostgreSQL (relacional), acceso mediante PDO (`pdo_pgsql`). |
| Sesión / Autenticación | Sesiones nativas de PHP (`$_SESSION`, cookie de sesión) con contraseñas cifradas con `password_hash` (bcrypt). |
| Contenedor / Despliegue | Docker (Dockerfile basado en `php:8.3-apache`), desplegado en Render. |
| Control de versiones | Git / GitHub. |

No se utilizan gestores de paquetes de PHP (Composer) ni de JavaScript (npm): el proyecto se ejecuta directamente con PHP y archivos estáticos.

---

## 2. Arquitectura de Software

### 2.1 Diagrama Estructural

El sistema es una arquitectura **cliente–servidor** en tres capas lógicas: cliente (navegador), servidor de aplicación (Apache + PHP) y base de datos (PostgreSQL).

```mermaid
flowchart LR
    subgraph Cliente["Cliente (Navegador)"]
        HTML["Vistas HTML<br/>frontend/views"]
        CSS["Estilos CSS<br/>frontend/css"]
        JS["Lógica JavaScript + fetch<br/>frontend/js"]
    end

    subgraph Servidor["Servidor de Aplicación<br/>Apache + PHP 8.3 (Docker)"]
        API["Capa API / Enrutamiento<br/>backend/api"]
        CTRL["Controladores<br/>backend/controllers"]
        MODEL["Modelos de dominio<br/>backend/models"]
        DAO["DAO (acceso a datos)<br/>backend/dao"]
        CONN["Conexión PDO<br/>backend/config/conexion.php"]
    end

    DB[("PostgreSQL")]

    HTML --> JS
    CSS --> HTML
    JS -- "HTTP/JSON" --> API
    API --> CTRL
    CTRL --> MODEL
    CTRL --> DAO
    DAO --> MODEL
    DAO --> CONN
    CONN -- "SQL (PDO)" --> DB
```

Flujo general: el navegador descarga las vistas y el JavaScript; el JavaScript llama a la capa API con `fetch`; la API delega en un controlador; el controlador usa un DAO; el DAO ejecuta SQL contra PostgreSQL a través de PDO; la respuesta regresa como JSON y el JavaScript actualiza la vista.

### 2.2 Patrón MVC

El proyecto aplica MVC con una **capa API** que actúa como punto de entrada HTTP (router por recurso). La equivalencia con la estructura exigida es:

| Componente MVC | Ubicación real en el proyecto | Equivalencia pedida |
|----------------|-------------------------------|---------------------|
| Vistas (View) | `frontend/views/*.html` + `frontend/js/*.js` + `frontend/css/*.css` | `/public` |
| Controladores (Controller) | `backend/controllers/*.php` | `/src/controllers` |
| Modelos (Model) | `backend/models/*.php` | `/src/models` |
| Acceso a datos (DAO) | `backend/dao/*.php` | `/src/dao` |
| Enrutamiento/API | `backend/api/*.php` | (capa intermedia) |
| Configuración/conexión | `backend/config/conexion.php` | `/src/config` |

Explicación de cada capa:

- **Vistas**: páginas HTML (`index.html`, `login.html`, `registro.html`, `producto.html`, `carrito.html`, `misPedidos.html`, `admin.html`). El renderizado de datos es del lado del cliente: los archivos de `frontend/js` consumen la API y construyen el DOM. Los estilos viven en `frontend/css`.
- **Controladores**: clases `UsuarioController`, `ProductoController`, `CategoriaController`, `MascotaController`, `PedidoController` y `DashboardController`. Contienen las **validaciones de negocio** y orquestan las llamadas a los DAO.
- **Modelos**: clases de dominio `Usuario`, `Administrador`, `Cliente`, `Categoria`, `Mascota`, `Producto`, `Pedido` y `Contener`. Representan las entidades y algunos comportamientos (por ejemplo `Producto::stockBajo()` y `Contener::calcularSubtotal()`).
- **DAO**: clases `UsuarioDAO`, `ProductoDAO`, `CategoriaDAO`, `MascotaDAO`, `PedidoDAO` y `DashboardDAO`. Concentran todo el SQL y las transacciones.

```mermaid
sequenceDiagram
    participant U as Usuario (Navegador)
    participant V as Vista (HTML + JS)
    participant A as API (backend/api)
    participant C as Controlador
    participant D as DAO
    participant DB as PostgreSQL

    U->>V: Interacción (clic, formulario)
    V->>A: fetch (HTTP + JSON)
    A->>C: Invoca método del controlador
    C->>D: Operación de negocio/datos
    D->>DB: Sentencia SQL (PDO, prepared)
    DB-->>D: Filas/resultados
    D-->>C: Objetos/arreglos
    C-->>A: Resultado
    A-->>V: Respuesta JSON
    V-->>U: Vista actualizada
```

### 2.3 Patrón DAO

El patrón **DAO (Data Access Object)** se implementa en `backend/dao/`. Cada DAO:

1. Obtiene una conexión PDO en su constructor mediante `Conexion::conectar()`.
2. Usa **consultas preparadas** (protección contra inyección SQL).
3. Encapsula operaciones transaccionales con `beginTransaction()`, `commit()` y `rollBack()` cuando la operación afecta varias tablas.
4. Mapea resultados a modelos (`PDO::FETCH_CLASS`) o a arreglos asociativos (`PDO::FETCH_ASSOC`).

La clase que gestiona exclusivamente la conexión con la base de datos es `Conexion`, en `backend/config/conexion.php`:

- En **producción** lee variables de entorno: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` y fuerza `sslmode=require`.
- En **local** (si no existen las variables de entorno) lee el archivo `.env` de la raíz con `parse_ini_file` y usa `sslmode=prefer`.

Ejemplo de transacción representativa (`PedidoDAO::crear`): abre transacción, inserta el pedido, recorre los productos con `SELECT ... FOR UPDATE` para bloquear la fila, valida stock, inserta el detalle en `contener`, descuenta stock en `producto` y hace `commit`; ante cualquier error ejecuta `rollBack`.

---

## 3. Modelo de Datos

El modelo es **relacional (PostgreSQL)**.

### 3.1 Diagrama Entidad-Relación (DER)

```mermaid
erDiagram
    USUARIO ||--o| CLIENTE : "es un"
    USUARIO ||--o| ADMINISTRADOR : "es un"
    CATEGORIA ||--o{ PRODUCTO : "clasifica"
    PRODUCTO ||--o{ SERVIR : "se asocia"
    MASCOTA ||--o{ SERVIR : "se asocia"
    CLIENTE ||--o{ PEDIDO : "realiza"
    PEDIDO ||--o{ CONTENER : "incluye"
    PRODUCTO ||--o{ CONTENER : "aparece en"

    USUARIO {
        int id_usuario PK
        varchar nombre
        varchar apellido
        varchar correo UK
        varchar clave
        timestamp fecha_registro
    }
    CLIENTE {
        int id_usuario PK, FK
        varchar telefono
        varchar ciudad
        varchar via
        varchar numero
    }
    ADMINISTRADOR {
        int id_usuario PK, FK
    }
    CATEGORIA {
        int id_categoria PK
        varchar nombre UK
    }
    MASCOTA {
        int id_mascota PK
        varchar tipo UK
    }
    PRODUCTO {
        int id_producto PK
        varchar nombre
        text descripcion
        text especificaciones
        numeric precio
        int stock
        int stock_minimo
        text imagen_url
        date fecha_vencimiento
        boolean activo
        timestamp fecha_registro
        int id_categoria FK
    }
    PEDIDO {
        int id_pedido PK
        timestamp fecha_pedido
        int id_cliente FK
    }
    CONTENER {
        int id_pedido PK, FK
        int id_producto PK, FK
        int cantidad
        numeric precio_unitario
    }
    SERVIR {
        int id_producto PK, FK
        int id_mascota PK, FK
    }
```

Relaciones:

- `usuario` se especializa en `cliente` (1:0..1) o `administrador` (1:0..1). El rol se determina por la tabla en la que exista el `id_usuario`.
- `categoria` 1:N `producto`.
- `producto` N:M `mascota`, resuelta por la tabla `servir`.
- `cliente` 1:N `pedido`.
- `pedido` N:M `producto`, resuelta por la tabla `contener` (guarda `cantidad` y `precio_unitario` histórico).

### 3.2 Diccionario de datos

#### Tabla `usuario`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_usuario` | SERIAL | PK | Identificador del usuario. |
| `nombre` | VARCHAR(50) | NOT NULL | Nombre. |
| `apellido` | VARCHAR(50) | NOT NULL | Apellido. |
| `correo` | VARCHAR(150) | NOT NULL, UNIQUE | Correo (usuario de acceso). |
| `clave` | VARCHAR(255) | NOT NULL | Contraseña cifrada (bcrypt). |
| `fecha_registro` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de alta. |

#### Tabla `cliente`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_usuario` | INTEGER | PK, FK → `usuario(id_usuario)` | Usuario asociado. |
| `telefono` | VARCHAR(20) | NOT NULL | Teléfono. |
| `ciudad` | VARCHAR(80) | NOT NULL | Ciudad. |
| `via` | VARCHAR(100) | NOT NULL | Vía de dirección. |
| `numero` | VARCHAR(30) | NOT NULL | Número de dirección. |

#### Tabla `administrador`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_usuario` | INTEGER | PK, FK → `usuario(id_usuario)` | Usuario con rol administrador. |

#### Tabla `categoria`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_categoria` | SERIAL | PK | Identificador. |
| `nombre` | VARCHAR(80) | NOT NULL, UNIQUE | Nombre de categoría. |

#### Tabla `mascota`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_mascota` | SERIAL | PK | Identificador. |
| `tipo` | VARCHAR(30) | NOT NULL, UNIQUE, CHECK IN ('Perro','Gato') | Tipo de mascota. |

#### Tabla `producto`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_producto` | SERIAL | PK | Identificador. |
| `nombre` | VARCHAR(150) | NOT NULL | Nombre. |
| `descripcion` | TEXT | NOT NULL | Descripción. |
| `especificaciones` | TEXT | NOT NULL | Especificaciones. |
| `precio` | NUMERIC(12,2) | NOT NULL, CHECK > 0 | Precio unitario (COP). |
| `stock` | INTEGER | NOT NULL, DEFAULT 0, CHECK >= 0 | Unidades disponibles. |
| `stock_minimo` | INTEGER | NOT NULL, CHECK >= 0 | Umbral para alerta de stock. |
| `imagen_url` | TEXT | NOT NULL | URL de imagen (o `predeterminada.png`). |
| `fecha_vencimiento` | DATE | NULL | Fecha de vencimiento (perecederos). |
| `activo` | BOOLEAN | NOT NULL, DEFAULT TRUE | Eliminación lógica. |
| `fecha_registro` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de alta. |
| `id_categoria` | INTEGER | NOT NULL, FK → `categoria(id_categoria)` | Categoría. |

#### Tabla `pedido`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_pedido` | SERIAL | PK | Identificador. |
| `fecha_pedido` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha del pedido. |
| `id_cliente` | INTEGER | NOT NULL, FK → `cliente(id_usuario)` | Cliente que compra. |

#### Tabla `contener`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_pedido` | INTEGER | PK, FK → `pedido(id_pedido)` | Pedido. |
| `id_producto` | INTEGER | PK, FK → `producto(id_producto)` | Producto. |
| `cantidad` | INTEGER | NOT NULL, CHECK > 0 | Unidades compradas. |
| `precio_unitario` | NUMERIC(12,2) | NOT NULL, CHECK > 0 | Precio al momento de la compra. |

#### Tabla `servir`

| Columna | Tipo | Restricciones | Descripción |
|---------|------|---------------|-------------|
| `id_producto` | INTEGER | PK, FK → `producto(id_producto)` | Producto. |
| `id_mascota` | INTEGER | PK, FK → `mascota(id_mascota)` | Tipo de mascota destino. |

### 3.3 Script de creación de tablas

El script completo (con datos iniciales) está en `database/pawtitas.sql`. El DDL de creación es:

```sql
CREATE TABLE usuario (
    id_usuario SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    apellido VARCHAR(50) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    clave VARCHAR(255) NOT NULL,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cliente (
    id_usuario INTEGER PRIMARY KEY,
    telefono VARCHAR(20) NOT NULL,
    ciudad VARCHAR(80) NOT NULL,
    via VARCHAR(100) NOT NULL,
    numero VARCHAR(30) NOT NULL,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE administrador (
    id_usuario INTEGER PRIMARY KEY,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE categoria (
    id_categoria SERIAL PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE mascota (
    id_mascota SERIAL PRIMARY KEY,
    tipo VARCHAR(30) NOT NULL UNIQUE,
    CHECK (tipo IN ('Perro', 'Gato'))
);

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
    FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria),
    CHECK (precio > 0),
    CHECK (stock >= 0),
    CHECK (stock_minimo >= 0)
);

CREATE TABLE pedido (
    id_pedido SERIAL PRIMARY KEY,
    fecha_pedido TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_cliente INTEGER NOT NULL,
    FOREIGN KEY (id_cliente) REFERENCES cliente(id_usuario)
);

CREATE TABLE contener (
    id_pedido INTEGER NOT NULL,
    id_producto INTEGER NOT NULL,
    cantidad INTEGER NOT NULL,
    precio_unitario NUMERIC(12,2) NOT NULL,
    PRIMARY KEY (id_pedido, id_producto),
    FOREIGN KEY (id_pedido) REFERENCES pedido(id_pedido),
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
    CHECK (cantidad > 0),
    CHECK (precio_unitario > 0)
);

CREATE TABLE servir (
    id_producto INTEGER NOT NULL,
    id_mascota INTEGER NOT NULL,
    PRIMARY KEY (id_producto, id_mascota),
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
    FOREIGN KEY (id_mascota) REFERENCES mascota(id_mascota)
);
```

Datos iniciales incluidos en el script:

- 6 categorías: Alimentación, Juguetes, Higiene y cuidado, Accesorios, Camas y descanso, Comederos y bebederos.
- 2 tipos de mascota: Perro (id 1) y Gato (id 2).
- 3 productos de prueba y sus asociaciones en `servir`.

> Nota: el registro público (`registro.php`) solo crea **clientes**. El usuario **administrador** no se crea desde la interfaz; debe existir previamente en la base de datos (insertado manualmente en `usuario` + `administrador` con la clave cifrada en bcrypt).

---

## 4. Endpoints y Rutas (API REST)

Todas las rutas son archivos PHP bajo `backend/api/`. El cliente las invoca con la base relativa `../../backend/api/` (definida en `frontend/js/api.js`). En producción quedan bajo `https://pawtitas.onrender.com/backend/api/`.

Convenciones:

- Formato de intercambio: **JSON** (`Content-Type: application/json; charset=utf-8`).
- Autenticación/roles: **sesión PHP** (cookie `PHPSESSID`). Roles: `cliente` y `administrador`.
- Errores estándar: `{ "error": "mensaje" }`.
- Códigos: `200` OK, `201` creado, `400` datos inválidos, `401` no autenticado, `403` sin permisos, `404` no encontrado, `405` método no permitido, `409` conflicto, `500` error de base de datos.

### 4.1 Resumen de rutas

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/backend/api/auth.php` | — | Consulta la sesión actual. |
| POST | `/backend/api/auth.php` | — | Inicia sesión. |
| DELETE | `/backend/api/auth.php` | — | Cierra sesión. |
| POST | `/backend/api/registro.php` | — | Registra un cliente. |
| GET | `/backend/api/categorias.php` | — | Lista categorías. |
| GET | `/backend/api/mascotas.php` | — | Lista tipos de mascota. |
| GET | `/backend/api/productos.php` | — | Lista/filtra o consulta un producto. |
| POST | `/backend/api/productos.php` | Admin | Crea un producto. |
| PUT | `/backend/api/productos.php?id={id}` | Admin | Actualiza un producto. |
| DELETE | `/backend/api/productos.php?id={id}` | Admin | Elimina/desactiva un producto. |
| GET | `/backend/api/pedidos.php` | Cliente/Admin | Lista pedidos (propias o todos). |
| POST | `/backend/api/pedidos.php` | Cliente | Registra un pedido (compra). |
| GET | `/backend/api/dashboard.php` | Admin | Resumen y alertas de inventario. |

### 4.2 Autenticación — `auth.php`

**GET** — consultar sesión.

- Request: sin cuerpo.
- Response `200`:
```json
{ "autenticado": true, "usuario": { "id_usuario": 3, "nombre": "Ana", "apellido": "Pérez", "correo": "ana@correo.com", "rol": "cliente" } }
```
Sin sesión: `{ "autenticado": false, "usuario": null }`.

**POST** — iniciar sesión.

- Request:
```json
{ "correo": "ana@correo.com", "clave": "miClave123" }
```
- Response `200`:
```json
{ "mensaje": "Sesión iniciada correctamente", "usuario": { "id_usuario": 3, "nombre": "Ana", "apellido": "Pérez", "correo": "ana@correo.com", "rol": "cliente" } }
```
- Errores: `400` datos no válidos; `401` `{ "error": "Correo o clave incorrectos" }`.

**DELETE** — cerrar sesión. Response `200` `{ "mensaje": "Sesión cerrada correctamente" }`.

### 4.3 Registro de cliente — `registro.php`

**POST** — registra un cliente (rol `cliente`).

- Request:
```json
{
  "nombre": "Ana",
  "apellido": "Pérez",
  "correo": "ana@correo.com",
  "clave": "miClave123",
  "telefono": "3001234567",
  "ciudad": "Medellín",
  "via": "Calle 50",
  "numero": "45-20"
}
```
- Validaciones: todos los campos obligatorios; correo válido; contraseña entre 8 y 72 caracteres.
- Response `201`:
```json
{ "mensaje": "Cliente registrado correctamente", "id_usuario": 3 }
```
- Errores: `400` `{ "error": "..." }`; `409` `{ "error": "El correo ya está registrado" }`.

### 4.4 Categorías — `categorias.php`

**GET** — lista categorías ordenadas por nombre.

- Response `200`:
```json
[
  { "id_categoria": 1, "nombre": "Accesorios" },
  { "id_categoria": 2, "nombre": "Alimentación" }
]
```

### 4.5 Mascotas — `mascotas.php`

**GET** — lista tipos de mascota.

- Response `200`:
```json
[
  { "id_mascota": 1, "tipo": "Perro" },
  { "id_mascota": 2, "tipo": "Gato" }
]
```

### 4.6 Productos — `productos.php`

**GET** — listar/filtrar (solo productos con `activo = TRUE`).

Query params opcionales: `categoria` (id), `mascota` (id), `busqueda` (nombre, `ILIKE`).

- Ejemplo: `GET /backend/api/productos.php?categoria=2&mascota=1&busqueda=pelota`
- Response `200` (arreglo de productos; cada uno incluye `mascotas` como arreglo de ids):
```json
[
  {
    "id_producto": 1,
    "nombre": "Pelota de goma",
    "descripcion": "Juguete resistente para perros",
    "especificaciones": "Material: goma. Diámetro: 7 cm",
    "precio": "15000.00",
    "stock": 20,
    "stock_minimo": 5,
    "imagen_url": "https://...",
    "fecha_vencimiento": null,
    "activo": true,
    "id_categoria": 2,
    "mascotas": [1]
  }
]
```

**GET** con `?id={id}` — consultar un producto.

- Response `200`: objeto producto (incluye `mascotas`). `404` `{ "error": "Producto no encontrado" }`.

**POST** — crear producto (**solo administrador**).

- Request:
```json
{
  "nombre": "Snack dental",
  "descripcion": "Snack para higiene dental",
  "especificaciones": "Peso: 200 g",
  "precio": 12000,
  "stock": 30,
  "stock_minimo": 10,
  "id_categoria": 1,
  "mascotas": [1, 2],
  "imagen_url": "https://...",
  "fecha_vencimiento": "2026-12-31"
}
```
- Validaciones: `nombre`, `descripcion`, `especificaciones`, `id_categoria`, `mascotas` obligatorios; `precio > 0`; `stock` y `stock_minimo` enteros `>= 0`; `mascotas` solo ids `1` o `2`, sin repetidos; `imagen_url` vacía, `predeterminada.png` o URL `http(s)` válida.
- Response `201` `{ "mensaje": "Producto registrado correctamente", "id_producto": 4 }`.
- Errores: `400` validación; `401` no autenticado; `403` sin permisos.

**PUT** con `?id={id}` — actualizar producto (**solo administrador**). Mismo cuerpo que POST. Response `200` `{ "mensaje": "Producto actualizado correctamente" }`; `404` no encontrado; `400` validación.

**DELETE** con `?id={id}` — eliminar/desactivar (**solo administrador**).

- Si el producto tiene pedidos asociados → **eliminación lógica** (`activo = FALSE`).
- Si no tiene pedidos → **eliminación física** (y se borran sus filas en `servir`).
- Response `200`:
```json
{ "mensaje": "Producto desactivado correctamente", "tipo": "logica" }
```
o `{ "mensaje": "Producto eliminado correctamente", "tipo": "fisica" }`. `404` no encontrado.

### 4.7 Pedidos — `pedidos.php`

**GET** — listar pedidos (requiere sesión).

- `administrador` → todos los pedidos.
- `cliente` → solo sus pedidos.
- Response `200`:
```json
[
  {
    "id_pedido": 7,
    "fecha_pedido": "2026-05-10 14:32:00",
    "id_cliente": 3,
    "nombre": "Ana",
    "apellido": "Pérez",
    "total": "45000.00",
    "productos": [
      { "id_producto": 1, "nombre": "Pelota de goma", "cantidad": 2, "precio_unitario": "15000.00", "subtotal": "30000.00" },
      { "id_producto": 3, "nombre": "Comedero de acero", "cantidad": 1, "precio_unitario": "15000.00", "subtotal": "15000.00" }
    ]
  }
]
```
- Errores: `401` no autenticado; `403` rol no autorizado.

**POST** — registrar pedido (**solo cliente**).

- Request:
```json
{ "productos": [ { "id_producto": 1, "cantidad": 2 }, { "id_producto": 3, "cantidad": 1 } ] }
```
- Comportamiento: transacción con bloqueo `FOR UPDATE`; valida producto activo y stock suficiente; guarda `precio_unitario` actual; descuenta `stock`; rechaza carrito vacío, cantidades/productos inválidos y productos repetidos.
- Response `201` `{ "mensaje": "Pedido registrado correctamente", "id_pedido": 7 }`.
- Errores: `400` `{ "error": "El carrito está vacío" | "Producto o cantidad no válida" | "Hay productos repetidos" | "Producto no disponible" | "Stock insuficiente para ..." }`; `401`; `403`.

### 4.8 Dashboard — `dashboard.php`

**GET** — resumen y alertas (**solo administrador**).

- Response `200`:
```json
{
  "resumen": {
    "total_productos": 3,
    "total_unidades": 45,
    "total_clientes": 5,
    "total_pedidos": 7,
    "total_ventas": "320000.00"
  },
  "total_alertas": 1,
  "alertas": [
    { "id_producto": 2, "nombre": "Rascador para gatos", "stock": 2, "stock_minimo": 3, "imagen_url": "https://..." }
  ]
}
```
- Errores: `401`; `403`.

---

## 5. Estructura de Archivos y Directorios

Separación estricta aplicada (la carpeta `frontend/` cumple el rol de `/public`, y `backend/` contiene `controllers`, `models` y `dao`):

```
pawtitas/
├── Dockerfile
├── index.php                        # Redirige a frontend/views/index.html
├── .htaccess                        # Oculta carpetas internas y archivos .sql
├── .dockerignore
├── .gitignore                       # Ignora .env (credenciales locales)
│
├── database/
│   └── pawtitas.sql                 # DDL + datos iniciales
│
├── frontend/                        # === /public (HTML, CSS, JS del cliente) ===
│   ├── css/
│   │   ├── estilos.css
│   │   └── admin.css
│   ├── img/
│   │   ├── ilustraciones/
│   │   └── productos/
│   ├── js/
│   │   ├── api.js                   # Utilidades fetch + formato
│   │   ├── gestionCarrito.js        # Carrito en localStorage
│   │   ├── catalogo.js
│   │   ├── producto.js
│   │   ├── carrito.js
│   │   ├── login.js
│   │   ├── registro.js
│   │   ├── sesion.js
│   │   ├── misPedidos.js
│   │   └── admin.js
│   └── views/
│       ├── index.html
│       ├── login.html
│       ├── registro.html
│       ├── producto.html
│       ├── carrito.html
│       ├── misPedidos.html
│       └── admin.html
│
└── backend/
    ├── api/                         # Enrutamiento / endpoints HTTP
    │   ├── auth.php
    │   ├── registro.php
    │   ├── categorias.php
    │   ├── mascotas.php
    │   ├── productos.php
    │   ├── pedidos.php
    │   └── dashboard.php
    ├── config/
    │   └── conexion.php             # Conexión PDO (env o .env)
    ├── controllers/                 # === /src/controllers ===
    │   ├── usuarioController.php
    │   ├── productoController.php
    │   ├── categoriaController.php
    │   ├── mascotaController.php
    │   ├── pedidoController.php
    │   └── dashboardController.php
    ├── models/                      # === /src/models ===
    │   ├── usuario.php
    │   ├── administrador.php
    │   ├── cliente.php
    │   ├── categoria.php
    │   ├── mascota.php
    │   ├── producto.php
    │   ├── pedido.php
    │   └── contener.php
    └── dao/                         # === /src/dao ===
        ├── usuarioDAO.php
        ├── productoDAO.php
        ├── categoriaDAO.php
        ├── mascotaDAO.php
        ├── pedidoDAO.php
        └── dashboardDAO.php
```

Notas de seguridad del despliegue:

- `.htaccess` bloquea el acceso web a `backend/config`, `backend/dao`, `backend/models`, `backend/controllers`, a la carpeta `database/` y a archivos `.sql`/ocultos.
- `.gitignore` excluye `.env`, `.env.*`, `*.log`, `*.backup`, `*.dump` (no se suben credenciales ni respaldos).
- `.dockerignore` excluye `.env`, `.git`, `database/` y archivos temporales del contexto de construcción.

---

## 6. Guía de Despliegue y Ejecución Local

### 6.1 Variables de entorno necesarias (`.env`)

El archivo `.env` se ubica en la **raíz del proyecto** (junto a `index.php`) y **no se versiona** (está en `.gitignore`). Se lee solo en entorno local; en producción se usan variables de entorno del proveedor.

Formato INI:

```ini
DB_HOST=localhost
DB_PORT=5432
DB_NAME=pawtitas
DB_USER=pawtitas
DB_PASSWORD=tu_clave_segura
```

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `DB_HOST` | Host del servidor PostgreSQL. | `localhost` |
| `DB_PORT` | Puerto de PostgreSQL. | `5432` |
| `DB_NAME` | Nombre de la base de datos. | `pawtitas` |
| `DB_USER` | Usuario de la base de datos. | `pawtitas` |
| `DB_PASSWORD` | Contraseña del usuario. | `********` |

En producción **no** se crea `.env`: se configuran esas mismas variables en el panel del proveedor (Render). La conexión forzar�a `sslmode=require`.

### 6.2 Instrucciones paso a paso para levantar el entorno

#### Opción A — Docker (recomendada, reproduce el despliegue)

Requisitos: Docker Desktop.

1. Crear la base de datos PostgreSQL y cargar el esquema:
   ```bash
   docker run -d --name pawtitas-db \
     -e POSTGRES_DB=pawtitas \
     -e POSTGRES_USER=pawtitas \
     -e POSTGRES_PASSWORD=pawtitas \
     -p 5432:5432 postgres:16
   ```
   Cargar el script (PowerShell):
   ```powershell
   Get-Content .\database\pawtitas.sql | docker exec -i pawtitas-db psql -U pawtitas -d pawtitas
   ```

2. Construir y ejecutar la aplicación con el `Dockerfile` del proyecto (la app debe poder alcanzar la base por red de Docker). Un `docker-compose.yml` mínimo para desarrollo local:
   ```yaml
   services:
     db:
       image: postgres:16
       environment:
         POSTGRES_DB: pawtitas
         POSTGRES_USER: pawtitas
         POSTGRES_PASSWORD: pawtitas
       ports:
         - "5432:5432"
       volumes:
         - ./database/pawtitas.sql:/docker-entrypoint-initdb.d/pawtitas.sql:ro
         - pawtitas_datos:/var/lib/postgresql/data

     app:
       build: .
       environment:
         DB_HOST: db
         DB_PORT: 5432
         DB_NAME: pawtitas
         DB_USER: pawtitas
         DB_PASSWORD: pawtitas
       ports:
         - "8080:80"
       depends_on:
         - db

   volumes:
     pawtitas_datos:
   ```
   Luego:
   ```bash
   docker compose up --build
   ```

3. Abrir `http://localhost:8080/frontend/views/index.html`.

#### Opción B — PHP + PostgreSQL instalados localmente

Requisitos: PHP 8.3 con extensiones `pdo_pgsql` y `pgsql`, y PostgreSQL 14+.

1. Crear la base de datos y el usuario:
   ```sql
   CREATE DATABASE pawtitas;
   CREATE USER pawtitas WITH PASSWORD 'pawtitas';
   GRANT ALL PRIVILEGES ON DATABASE pawtitas TO pawtitas;
   ```
2. Cargar el esquema:
   ```bash
   psql -U pawtitas -d pawtitas -f database/pawtitas.sql
   ```
3. Crear el archivo `.env` en la raíz (ver 6.1).
4. Levantar el servidor embebido de PHP desde la raíz del proyecto:
   ```bash
   php -S localhost:8000
   ```
   Abrir `http://localhost:8000/` (redirige a `frontend/views/index.html`).

> Para reproducir reglas de `.htaccess` (bloqueo de carpetas internas), usar Apache con `mod_rewrite` (por ejemplo el contenedor Docker del proyecto es la forma más fiel). Con `php -S` esas reglas no aplican; es solo para desarrollo.

#### Opción C — XAMPP / Apache + PostgreSQL

XAMPP incluye Apache y PHP, pero **no** incluye PostgreSQL ni la extensión `pdo_pgsql` de forma predeterminada:

1. Instalar PostgreSQL y crear la base/usuario como en la Opción B.
2. Habilitar `pdo_pgsql` y `pgsql` en el `php.ini` de XAMPP (descomentar `extension=pdo_pgsql` y `extension=pgsql`, ajustando `extension_dir` a los DLL de PostgreSQL).
3. Copiar el proyecto dentro de `htdocs/pawtitas`.
4. Crear el `.env` en la raíz.
5. Habilitar `mod_rewrite` y `AllowOverride All` en Apache.
6. Abrir `http://localhost/pawtitas/`.

### 6.3 Despliegue en Render (producción)

1. Subir los cambios a la rama `main` del repositorio en GitHub.
2. En Render, crear un **Web Service** conectado al repositorio, con entorno **Docker** (usa el `Dockerfile` del proyecto).
3. Crear (o reutilizar) una instancia **PostgreSQL** en Render.
4. Configurar en el Web Service las variables de entorno `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` con los datos de la instancia PostgreSQL.
5. Desplegar. Apache sirve el sitio en el puerto 80 del contenedor; `index.php` redirige al catálogo.
6. Cargar el esquema en la base de datos de producción (si es nueva) usando `database/pawtitas.sql` desde la consola/psql de Render.

### 6.4 URL pública del proyecto

- Tienda: <https://pawtitas.onrender.com/frontend/views/index.html>
- Inicio de sesión: <https://pawtitas.onrender.com/frontend/views/login.html>
- Registro: <https://pawtitas.onrender.com/frontend/views/registro.html>
- Panel administrativo: <https://pawtitas.onrender.com/frontend/views/admin.html>
- Base de la API: <https://pawtitas.onrender.com/backend/api/>

---

## Anexo — Consideraciones técnicas relevantes

- **Autenticación y roles**: el rol se deduce consultando las tablas `administrador` y `cliente`. Las rutas de escritura de productos y el dashboard requieren rol `administrador`; el registro de pedidos requiere rol `cliente`.
- **Seguridad**: contraseñas con `password_hash`/`password_verify` (bcrypt); consultas preparadas PDO; `session_regenerate_id(true)` al iniciar sesión; protección de carpetas internas vía `.htaccess`.
- **Integridad del inventario**: la creación de pedidos es transaccional y bloquea filas (`FOR UPDATE`) para evitar sobreventa.
- **Eliminación lógica**: los productos con pedidos no se borran; se marcan `activo = FALSE` y dejan de listarse.
- **Control de perecederos**: la columna `fecha_vencimiento` almacena la caducidad; se registra/edita desde el formulario de producto. El dashboard muestra alertas de **stock** (no de vencimiento) en la versión actual.
