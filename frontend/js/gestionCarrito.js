// Claves para identificar los carritos
const CLAVE_VISITANTE = "carritoPawtitasVisitante";
const CLAVE_USUARIO = "usuarioCarritoPawtitas";

// Obtenemos la clave del carrito actual
function obtenerClaveCarrito() {
  const usuario = localStorage.getItem(CLAVE_USUARIO);

  return usuario ? "carritoPawtitas_" + usuario : CLAVE_VISITANTE;
}

// Obtenemos los productos guardados
function obtenerCarrito() {
  const datos = localStorage.getItem(obtenerClaveCarrito());

  return datos ? JSON.parse(datos) : [];
}

// Guardamos los cambios del carrito
function guardarCarrito(carrito) {
  localStorage.setItem(obtenerClaveCarrito(), JSON.stringify(carrito));

  actualizarContadorCarrito();
}

// Asociamos el carrito al cliente
function iniciarCarritoUsuario(usuario) {
  if (usuario.rol !== "cliente") {
    cerrarCarritoUsuario();
    return;
  }

  const carritoVisitante = JSON.parse(
    localStorage.getItem(CLAVE_VISITANTE) || "[]",
  );

  localStorage.setItem(CLAVE_USUARIO, usuario.id_usuario);

  const carritoUsuario = obtenerCarrito();

  // Conservamos los productos agregados como visitante
  carritoVisitante.forEach((producto) => {
    const existente = carritoUsuario.find(
      (item) => item.id_producto === producto.id_producto,
    );

    if (existente) {
      existente.cantidad = Math.min(
        existente.cantidad + producto.cantidad,
        Math.max(existente.cantidad, producto.stock),
      );
    } else {
      carritoUsuario.push(producto);
    }
  });

  guardarCarrito(carritoUsuario);

  localStorage.removeItem(CLAVE_VISITANTE);
}

// Volvemos al carrito de visitante
function cerrarCarritoUsuario() {
  localStorage.removeItem(CLAVE_USUARIO);

  actualizarContadorCarrito();
}

// Agregamos un producto al carrito
function agregarAlCarrito(producto, cantidad = 1) {
  const carrito = obtenerCarrito();
  const stock = Number(producto.stock);
  const id = Number(producto.id_producto);

  cantidad = Number(cantidad);

  // Validamos la cantidad seleccionada
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new Error("Cantidad no válida");
  }

  const existente = carrito.find((item) => item.id_producto === id);

  const cantidadActual = existente ? existente.cantidad : 0;

  // Verificamos que no se supere el stock
  if (cantidadActual + cantidad > stock) {
    throw new Error("No hay suficientes unidades disponibles");
  }

  if (existente) {
    existente.cantidad += cantidad;
  } else {
    carrito.push({
      id_producto: id,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      imagen_url: producto.imagen_url,
      stock: stock,
      cantidad: cantidad,
    });
  }

  guardarCarrito(carrito);
}

// Eliminamos un producto del carrito
function eliminarDelCarrito(id) {
  const carrito = obtenerCarrito().filter(
    (item) => item.id_producto !== Number(id),
  );

  guardarCarrito(carrito);
}

// Vaciamos el carrito actual
function vaciarCarrito() {
  localStorage.removeItem(obtenerClaveCarrito());

  actualizarContadorCarrito();
}

// Calculamos el total de unidades
function actualizarContadorCarrito() {
  const contador = document.getElementById("cantidadCarrito");

  if (contador) {
    const total = obtenerCarrito().reduce(
      (suma, producto) => suma + producto.cantidad,
      0,
    );

    contador.textContent = total;
  }
}

// Eliminamos el carrito antiguo que compartian los usuarios
localStorage.removeItem("carritoPawtitas");

actualizarContadorCarrito();
