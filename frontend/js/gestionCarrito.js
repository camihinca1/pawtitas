// Claves que utilizamos para identificar los carritos en el localStorage
const CLAVE_VISITANTE = "carritoPawtitasVisitante";
const CLAVE_USUARIO = "usuarioCarritoPawtitas";

// Obtenemos la clave del carrito que se esta utilizando
function obtenerClaveCarrito() {
  // Buscamos si hay un usuario asociado al carrito
  const usuario = localStorage.getItem(CLAVE_USUARIO);

  // Si hay un usuario, utilizamos su id para identificar su carrito
  // De lo contrario, utilizamos el carrito del visitante
  return usuario ? "carritoPawtitas_" + usuario : CLAVE_VISITANTE;
}

// Obtenemos los productos que tenemos guardados en el carrito
function obtenerCarrito() {
  const datos = localStorage.getItem(obtenerClaveCarrito());

  // Convertimos los datos guardados en un arreglo de productos
  // Si no hay datos guardados, retornamos un arreglo vacio
  return datos ? JSON.parse(datos) : [];
}

// Guardamos los cambios realizados en el carrito
function guardarCarrito(carrito) {
  // Convertimos el arreglo a texto para guardarlo en el localStorage
  localStorage.setItem(obtenerClaveCarrito(), JSON.stringify(carrito));

  // Actualizamos la cantidad de productos que se muestra en la pagina
  actualizarContadorCarrito();
}

// Asociamos el carrito al usuario cuando inicia sesion
function iniciarCarritoUsuario(usuario) {
  // Verificamos que el usuario tenga el rol de cliente
  // Los administradores no tienen un carrito asociado a su cuenta
  if (usuario.rol !== "cliente") {
    cerrarCarritoUsuario();
    return;
  }

  // Recuperamos los productos que se agregaron antes de iniciar sesion
  // Si el visitante no tenia productos, utilizamos un arreglo vacio
  const carritoVisitante = JSON.parse(
    localStorage.getItem(CLAVE_VISITANTE) || "[]",
  );

  // Guardamos el id del cliente para identificar su carrito
  localStorage.setItem(CLAVE_USUARIO, usuario.id_usuario);

  // Obtenemos los productos que el cliente ya tenia guardados
  const carritoUsuario = obtenerCarrito();

  // Recorremos los productos que se agregaron como visitante
  // Esto permite conservarlos despues de iniciar sesion
  carritoVisitante.forEach((producto) => {
    // Buscamos si el producto ya se encuentra en el carrito del cliente
    const existente = carritoUsuario.find(
      (item) => item.id_producto === producto.id_producto,
    );

    if (existente) {
      // Si el producto ya existe, intentamos sumar las cantidades
      // Limitamos la suma segun el stock guardado del producto
      // Conservamos la cantidad anterior si esta ya supera el stock
      existente.cantidad = Math.min(
        existente.cantidad + producto.cantidad,
        Math.max(existente.cantidad, producto.stock),
      );
    } else {
      // Si el producto no existe, lo agregamos al carrito del cliente
      carritoUsuario.push(producto);
    }
  });

  // Guardamos el carrito con los productos de ambos carritos
  guardarCarrito(carritoUsuario);

  // Eliminamos el carrito del visitante para no duplicar los productos
  localStorage.removeItem(CLAVE_VISITANTE);
}

// Volvemos al carrito de visitante cuando se cierra sesion
function cerrarCarritoUsuario() {
  // Eliminamos la referencia al usuario, pero no su carrito
  // Asi el cliente puede recuperar sus productos al iniciar sesion nuevamente
  localStorage.removeItem(CLAVE_USUARIO);

  actualizarContadorCarrito();
}

// Agregamos un producto al carrito
// Si no recibimos una cantidad, agregamos una unidad por defecto
function agregarAlCarrito(producto, cantidad = 1) {
  // Obtenemos los productos que ya tenemos en el carrito
  const carrito = obtenerCarrito();

  // Convertimos el stock y el id del producto a valores numericos
  const stock = Number(producto.stock);
  const id = Number(producto.id_producto);

  // Convertimos la cantidad seleccionada a un numero
  cantidad = Number(cantidad);

  // Validamos que la cantidad sea un numero entero mayor que cero
  // No permitimos cantidades negativas, decimales o iguales a cero
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new Error("Cantidad no válida");
  }

  // Buscamos si el producto ya se encuentra en el carrito
  const existente = carrito.find((item) => item.id_producto === id);

  // Si el producto existe, obtenemos la cantidad que ya tenemos
  // Si no existe, la cantidad actual es cero
  const cantidadActual = existente ? existente.cantidad : 0;

  // Sumamos la cantidad actual y la cantidad que se quiere agregar
  // Verificamos que esta suma no supere el stock disponible
  if (cantidadActual + cantidad > stock) {
    throw new Error("No hay suficientes unidades disponibles");
  }

  if (existente) {
    // Si el producto ya esta en el carrito, solo aumentamos su cantidad
    existente.cantidad += cantidad;
  } else {
    // Si el producto no existe, lo agregamos al arreglo del carrito
    // Guardamos los datos necesarios para mostrarlo posteriormente
    carrito.push({
      id_producto: id,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      imagen_url: producto.imagen_url,
      stock: stock,
      cantidad: cantidad,
    });
  }

  // Guardamos el carrito con los cambios realizados
  guardarCarrito(carrito);
}

// Eliminamos un producto del carrito por medio de su id
function eliminarDelCarrito(id) {
  // Utilizamos filter para conservar los productos con un id diferente
  // De esta manera eliminamos solamente el producto seleccionado
  const carrito = obtenerCarrito().filter(
    (item) => item.id_producto !== Number(id),
  );

  // Guardamos el carrito sin el producto eliminado
  guardarCarrito(carrito);
}

// Eliminamos todos los productos del carrito actual
function vaciarCarrito() {
  // Eliminamos solamente el carrito que se esta utilizando
  // Esto evita afectar los carritos de otros usuarios
  localStorage.removeItem(obtenerClaveCarrito());

  // Actualizamos el contador para que vuelva a mostrar cero
  actualizarContadorCarrito();
}

// Calculamos la cantidad total de unidades que hay en el carrito
function actualizarContadorCarrito() {
  // Buscamos el elemento del HTML donde mostramos la cantidad
  const contador = document.getElementById("cantidadCarrito");

  // Verificamos que el elemento exista en la pagina
  // Esto evita errores en las paginas que no tienen el contador
  if (contador) {
    // Utilizamos reduce para sumar las cantidades de todos los productos
    // La suma comienza desde cero
    const total = obtenerCarrito().reduce(
      (suma, producto) => suma + producto.cantidad,
      0,
    );

    // Mostramos la cantidad total de unidades en el contador
    contador.textContent = total;
  }
}

// Eliminamos el carrito antiguo que compartian todos los usuarios
// Ahora cada cliente tiene su propio carrito identificado por su id
localStorage.removeItem("carritoPawtitas");

// Actualizamos el contador cuando se carga el archivo
// Asi se muestran los productos que ya estaban guardados
actualizarContadorCarrito();
