// Obtenemos los elementos del HTML
const listaPedidos = document.getElementById("listaPedidos");
const mensajePedidos = document.getElementById("mensajePedidos");

// Consultamos los pedidos del cliente
async function cargarPedidos() {
  mensajePedidos.textContent = "Cargando pedidos...";

  try {
    // Verificamos que exista una sesion activa
    const sesion = await peticionAPI("auth.php");

    if (!sesion.autenticado) {
      window.location.href = "login.html";

      return;
    }

    // Solo los clientes pueden consultar su historial
    if (sesion.usuario.rol !== "cliente") {
      window.location.href = "admin.html";

      return;
    }

    // Consultamos los pedidos desde la API
    const pedidos = await peticionAPI("pedidos.php");

    mensajePedidos.textContent = "";

    renderizarPedidos(pedidos);
  } catch (error) {
    mensajePedidos.textContent = error.message;
    mensajePedidos.className = "mensajeError";
  }
}

// Organizamos la fecha del pedido
function formatearFecha(fecha) {
  return new Date(fecha.replace(" ", "T")).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Mostramos los pedidos del cliente
function renderizarPedidos(pedidos) {
  listaPedidos.innerHTML = "";

  // Verificamos si el cliente tiene compras
  if (pedidos.length === 0) {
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

    return;
  }

  // Creamos una tarjeta por cada pedido
  pedidos.forEach((pedido) => {
    const tarjeta = document.createElement("article");

    tarjeta.className = "tarjetaPedido";

    // Organizamos los productos del pedido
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
      .join("");

    // Mostramos la informacion general del pedido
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

    listaPedidos.appendChild(tarjeta);
  });
}

// Cargamos los pedidos al entrar a la pagina
cargarPedidos();
