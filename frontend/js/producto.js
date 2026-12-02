// Obtenemos los elementos del HTML
const detalleProducto = document.getElementById("detalleProducto");
const mensajeDetalle = document.getElementById("mensajeDetalle");

// Obtenemos el ID del producto desde la URL
const parametros = new URLSearchParams(window.location.search);
const idProducto = Number(parametros.get("id"));

// Consultamos el producto en la API
async function cargarProducto() {
  // Verificamos que el ID sea valido
  if (!Number.isInteger(idProducto) || idProducto <= 0) {
    mensajeDetalle.textContent = "Producto no válido";
    return;
  }

  mensajeDetalle.textContent = "Cargando producto...";

  try {
    // Solicitamos los datos del producto seleccionado
    const producto = await peticionAPI("productos.php?id=" + idProducto);

    renderizarProducto(producto);

    mensajeDetalle.textContent = "";
  } catch (error) {
    // Mostramos el error si falla la consulta
    mensajeDetalle.textContent = error.message;
  }
}

// Mostramos la informacion del producto
function renderizarProducto(producto) {
  // Verificamos si hay unidades disponibles
  const stock = Number(producto.stock);
  const disponible = stock > 0;

  // Convertimos los ID de las mascotas en sus nombres
  const mascotas = producto.mascotas
    .map((mascota) => (Number(mascota) === 1 ? "Perros" : "Gatos"))
    .join(" y ");

  // Construimos el contenido con los datos recibidos
  detalleProducto.innerHTML = `

        <!-- Imagen del producto -->
        <div class="imagenDetalle">
            <img
                src="${escaparHTML(obtenerImagen(producto.imagen_url))}"
                alt="${escaparHTML(producto.nombre)}"
            >
        </div>

        <!-- Informacion principal -->
        <div class="informacionDetalle">

            <span class="etiquetaMascota">
                ${escaparHTML(mascotas)}
            </span>

            <h1>${escaparHTML(producto.nombre)}</h1>

            <span class="precio precioDetalle">
                ${formatearPrecio(producto.precio)}
            </span>

            <p class="${disponible ? "disponible" : "agotado"}">
                ${disponible ? "Disponible" : "Agotado"}
            </p>

            <p>${escaparHTML(producto.descripcion)}</p>

            <!-- Cantidad que desea comprar el cliente -->
            <div class="selectorCantidad">

                <label for="cantidad">Cantidad</label>

                <div class="controlCantidad">

                    <button type="button" id="disminuir"
                        aria-label="Disminuir cantidad"
                        ${disponible ? "" : "disabled"}>
                        −
                    </button>

                    <input type="number" id="cantidad"
                        min="1" max="${Math.max(1, stock)}" value="1"
                        ${disponible ? "" : "disabled"}>

                    <button type="button" id="aumentar"
                        aria-label="Aumentar cantidad"
                        ${disponible ? "" : "disabled"}>
                        +
                    </button>

                </div>

                <small>${stock} unidades disponibles</small>

            </div>

            <!-- Boton deshabilitado si no hay stock -->
            <button type="button" id="agregarCarrito"
                class="botonPrincipal"
                ${disponible ? "" : "disabled"}>
                Agregar al carrito
            </button>

        </div>

        <!-- Caracteristicas del producto -->
        <section class="especificacionesDetalle">

            <h2>Especificaciones</h2>

            <p>${escaparHTML(producto.especificaciones)}</p>

        </section>
    `;

  // Mostramos la imagen predeterminada si la original falla
  verificarImagen(detalleProducto.querySelector("img"));

  // Activamos los controles de cantidad
  configurarCantidad(stock);
}
// Agregamos la cantidad seleccionada al carrito
document.getElementById("agregarCarrito").addEventListener("click", () => {
  const cantidad = Number(document.getElementById("cantidad").value);

  try {
    agregarAlCarrito(producto, cantidad);

    alert("Producto agregado al carrito");
  } catch (error) {
    alert(error.message);
  }
});

// Controlamos la cantidad seleccionada
function configurarCantidad(stock) {
  const cantidad = document.getElementById("cantidad");
  const disminuir = document.getElementById("disminuir");
  const aumentar = document.getElementById("aumentar");

  // No permitimos seleccionar cantidades si esta agotado
  if (stock <= 0) {
    return;
  }

  // Disminuimos la cantidad sin bajar de uno
  disminuir.addEventListener("click", () => {
    if (Number(cantidad.value) > 1) {
      cantidad.value = Number(cantidad.value) - 1;
    }
  });

  // Aumentamos la cantidad sin superar el stock
  aumentar.addEventListener("click", () => {
    if (Number(cantidad.value) < stock) {
      cantidad.value = Number(cantidad.value) + 1;
    }
  });

  // Validamos la cantidad si el cliente la escribe manualmente
  cantidad.addEventListener("change", () => {
    // Convertimos la cantidad en un numero entero
    let valor = Math.trunc(Number(cantidad.value));

    if (!Number.isFinite(valor) || valor < 1) {
      valor = 1;
    }

    if (valor > stock) {
      valor = stock;
    }

    cantidad.value = valor;
  });
}

// Cargamos el producto al entrar a la pagina
cargarProducto();
