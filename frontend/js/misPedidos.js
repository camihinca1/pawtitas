// Obtenemos los elementos del HTML donde vamos a mostrar los pedidos y mensajes
const listaPedidos = document.getElementById("listaPedidos");
const mensajePedidos = document.getElementById("mensajePedidos");

// Consultamos los pedidos realizados por el cliente
async function cargarPedidos() {
  // Mostramos un mensaje mientras esperamos la respuesta del servidor
  mensajePedidos.textContent = "Cargando pedidos...";

  try {
    // Consultamos la API para verificar si existe una sesion activa
    const sesion = await peticionAPI("auth.php");

    // Si el usuario no ha iniciado sesion, lo enviamos al login
    if (!sesion.autenticado) {
      window.location.href = "login.html";

      // Detenemos la ejecucion de la funcion
      return;
    }

    // Verificamos que el usuario tenga el rol de cliente
    // Los administradores no pueden consultar este historial de compras
    if (sesion.usuario.rol !== "cliente") {
      window.location.href = "admin.html";

      return;
    }

    // Consultamos los pedidos del cliente desde la API
    // Esperamos a que el backend nos retorne la informacion
    const pedidos = await peticionAPI("pedidos.php");

    // Eliminamos el mensaje de carga cuando recibimos los pedidos
    mensajePedidos.textContent = "";

    // Enviamos los pedidos a la funcion encargada de mostrarlos
    renderizarPedidos(pedidos);
  } catch (error) {
    // Capturamos los errores que se puedan presentar durante la consulta
    mensajePedidos.textContent = error.message;

    // Aplicamos la clase de CSS correspondiente a los mensajes de error
    mensajePedidos.className = "mensajeError";
  }
}

// Organizamos la fecha del pedido para mostrarla de una forma mas clara
function formatearFecha(fecha) {
  // Reemplazamos el espacio por una T para facilitar la conversion de la fecha
  // Utilizamos el formato de Colombia para mostrarla en español
  return new Date(fecha.replace(" ", "T")).toLocaleDateString("es-CO", {
    // Mostramos el dia como numero, el nombre del mes y el año
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Mostramos en el HTML los pedidos realizados por el cliente
function renderizarPedidos(pedidos) {
  // Limpiamos el contenido anterior para evitar que se repitan los pedidos
  listaPedidos.innerHTML = "";

  // Verificamos si el arreglo de pedidos esta vacio
  if (pedidos.length === 0) {
    // Si el cliente no tiene compras, mostramos un mensaje
    // Tambien agregamos un enlace para que pueda regresar al catalogo
    listaPedidos.innerHTML = `
            <div class="carritoVacio">
                <span>🐾</span>
                <h2>Todavía no tienes pedidos</h2>
                <p>Encuentra algo especial para tu mascota.</p>
                <a href="index.html#catalogo" class="botonPrincipal">
                    Explorar productos
                </a>
            </div>
        `;

    // Detenemos la funcion porque no hay pedidos para mostrar
    return;
  }

  // Recorremos el arreglo de pedidos utilizando forEach
  pedidos.forEach((pedido) => {
    // Creamos un elemento article para cada pedido del cliente
    const tarjeta = document.createElement("article");

    // Asignamos la clase de CSS que contiene el diseño de la tarjeta
    tarjeta.className = "tarjetaPedido";

    // Utilizamos map para recorrer los productos que pertenecen al pedido
    // Convertimos cada producto en un bloque de HTML con su informacion
    // Utilizamos escaparHTML para evitar que el nombre se interprete como codigo HTML
    // Convertimos la cantidad a un numero y organizamos los precios
    const productos = pedido.productos
      .map(
        (producto) => `

            <div class="detallePedido">

                <div>
                    <h3>${escaparHTML(producto.nombre)}</h3>

                    <p>
                        ${Number(producto.cantidad)} unidades ×
                        ${formatearPrecio(producto.precio_unitario)}
                    </p>
                </div>

                <span>
                    ${formatearPrecio(producto.subtotal)}
                </span>

            </div>

        `,
      )
      // Unimos todos los bloques de HTML en una sola cadena de texto
      // Utilizamos una cadena vacia para que no aparezcan comas entre los productos
      .join("");

    // Agregamos el contenido de la tarjeta utilizando innerHTML
    // Mostramos el numero del pedido, la fecha y el total de la compra
    // Tambien incluimos los productos que organizamos anteriormente
    tarjeta.innerHTML = `

            <div class="encabezadoPedido">

                <div>
                    <h2>Pedido #${Number(pedido.id_pedido)}</h2>

                    <p>${formatearFecha(pedido.fecha_pedido)}</p>
                </div>

                <span class="precio">
                    ${formatearPrecio(pedido.total)}
                </span>

            </div>

            <div class="productosPedido">
                ${productos}
            </div>

        `;

    // Agregamos la tarjeta creada al contenedor de pedidos del HTML
    // Repetimos este proceso por cada pedido que tenga el cliente
    listaPedidos.appendChild(tarjeta);
  });
}

// Ejecutamos la funcion al cargar el archivo
// Asi el cliente puede visualizar su historial al entrar a la pagina
cargarPedidos();
