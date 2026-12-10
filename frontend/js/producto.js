// Obtenemos los elementos del HTML donde mostramos el producto y los mensajes
const detalleProducto = document.getElementById("detalleProducto");
const mensajeDetalle = document.getElementById("mensajeDetalle");

// Obtenemos los parametros que vienen en la URL
const parametros = new URLSearchParams(window.location.search);

// Extraemos el id del producto seleccionado y lo convertimos a un numero
const idProducto = Number(parametros.get("id"));

// Consultamos la informacion del producto desde la API
async function cargarProducto() {
  // Verificamos que el id sea un numero entero mayor que cero
  // Si el id no es valido, no realizamos la peticion al backend
  if (!Number.isInteger(idProducto) || idProducto <= 0) {
    mensajeDetalle.textContent = "Producto no válido";
    return;
  }

  // Mostramos un mensaje mientras se consulta el producto
  mensajeDetalle.textContent = "Cargando producto...";

  try {
    // Enviamos el id como parametro para consultar un producto especifico
    // Utilizamos await para esperar la respuesta del servidor
    const producto = await peticionAPI("productos.php?id=" + idProducto);

    // Enviamos los datos recibidos a la funcion que muestra el producto
    renderizarProducto(producto);

    // Eliminamos el mensaje de carga cuando termina la consulta
    mensajeDetalle.textContent = "";
  } catch (error) {
    // Mostramos el mensaje de error si no se pudo consultar el producto
    mensajeDetalle.textContent = error.message;
  }
}

// Mostramos toda la informacion del producto seleccionado
function renderizarProducto(producto) {
  // Convertimos el stock a un valor numerico
  const stock = Number(producto.stock);

  // Determinamos si el producto esta disponible segun su stock
  const disponible = stock > 0;

  // Recorremos el arreglo de mascotas utilizando map
  // Si el id es 1 corresponde a perros, de lo contrario mostramos gatos
  // Utilizamos join para unir los nombres cuando el producto es para ambos
  const mascotas = producto.mascotas
    .map((mascota) => (Number(mascota) === 1 ? "Perros" : "Gatos"))
    .join(" y ");

  // Construimos el contenido del HTML con los datos recibidos del backend
  // Utilizamos escaparHTML para evitar que los datos se interpreten como codigo
  // Utilizamos condiciones para cambiar el contenido segun la disponibilidad
  detalleProducto.innerHTML = `

        <!-- Mostramos la imagen y el nombre como texto alternativo -->
        <div class="imagenDetalle">
            <img
                src="${escaparHTML(obtenerImagen(producto.imagen_url))}"
                alt="${escaparHTML(producto.nombre)}"
            >
        </div>

        <!-- Mostramos la informacion principal del producto -->
        <div class="informacionDetalle">

            <!-- Indicamos para que mascotas esta dirigido el producto -->
            <span class="etiquetaMascota">
                ${escaparHTML(mascotas)}
            </span>

            <h1>${escaparHTML(producto.nombre)}</h1>

            <!-- Mostramos el precio con el formato correspondiente -->
            <span class="precio precioDetalle">
                ${formatearPrecio(producto.precio)}
            </span>

            <!-- Cambiamos el mensaje y la clase segun el stock -->
            <p class="${disponible ? "disponible" : "agotado"}">
                ${disponible ? "Disponible" : "Agotado"}
            </p>

            <p>${escaparHTML(producto.descripcion)}</p>

            <!-- Permitimos seleccionar la cantidad que se desea comprar -->
            <div class="selectorCantidad">

                <!-- Asociamos el label con el campo de cantidad -->
                <label for="cantidad">Cantidad</label>

                <div class="controlCantidad">

                    <!-- Boton para disminuir la cantidad seleccionada -->
                    <button type="button" id="disminuir"
                        aria-label="Disminuir cantidad"
                        ${disponible ? "" : "disabled"}>
                        −
                    </button>

                    <!-- Establecemos una cantidad minima de 1 y maxima segun el stock -->
                    <!-- Utilizamos Math.max para que el maximo no sea menor que 1 -->
                    <input type="number" id="cantidad"
                        min="1" max="${Math.max(1, stock)}" value="1"
                        ${disponible ? "" : "disabled"}>

                    <!-- Boton para aumentar la cantidad seleccionada -->
                    <button type="button" id="aumentar"
                        aria-label="Aumentar cantidad"
                        ${disponible ? "" : "disabled"}>
                        +
                    </button>

                </div>

                <!-- Mostramos las unidades disponibles del producto -->
                <small>${stock} unidades disponibles</small>

            </div>

            <!-- Deshabilitamos el boton de compra si el producto esta agotado -->
            <button type="button" id="agregarCarrito"
                class="botonPrincipal"
                ${disponible ? "" : "disabled"}>
                Agregar al carrito
            </button>

        </div>

        <!-- Mostramos las caracteristicas adicionales del producto -->
        <section class="especificacionesDetalle">

            <h2>Especificaciones</h2>

            <p>${escaparHTML(producto.especificaciones)}</p>

        </section>
    `;

  // Buscamos la imagen dentro del contenedor utilizando querySelector
  // Si la imagen original falla, mostramos la imagen predeterminada
  verificarImagen(detalleProducto.querySelector("img"));

  // Configuramos los botones y el campo para seleccionar la cantidad
  configurarCantidad(stock);

  // Detectamos cuando el usuario presiona el boton de agregar al carrito
  document.getElementById("agregarCarrito").addEventListener("click", () => {
    // Obtenemos la cantidad seleccionada y la convertimos a un numero
    const cantidad = Number(document.getElementById("cantidad").value);

    try {
      // Enviamos el producto y la cantidad a la funcion que maneja el carrito
      agregarAlCarrito(producto, cantidad);

      // Informamos al usuario que el producto se agrego correctamente
      alert("Producto agregado al carrito");
    } catch (error) {
      // Mostramos el error si no se pudo agregar el producto
      // Por ejemplo, cuando la cantidad supera el stock disponible
      alert(error.message);
    }
  });
}

// Controlamos la cantidad de unidades que el usuario desea comprar
function configurarCantidad(stock) {
  // Obtenemos el campo de cantidad y los botones para modificarlo
  const cantidad = document.getElementById("cantidad");
  const disminuir = document.getElementById("disminuir");
  const aumentar = document.getElementById("aumentar");

  // Si el producto esta agotado, no configuramos los eventos de los controles
  if (stock <= 0) {
    return;
  }

  // Detectamos cuando el usuario presiona el boton de disminuir
  disminuir.addEventListener("click", () => {
    // Solo restamos una unidad si la cantidad actual es mayor que 1
    // Asi evitamos seleccionar cantidades iguales a cero o negativas
    if (Number(cantidad.value) > 1) {
      cantidad.value = Number(cantidad.value) - 1;
    }
  });

  // Detectamos cuando el usuario presiona el boton de aumentar
  aumentar.addEventListener("click", () => {
    // Solo sumamos una unidad si la cantidad es menor que el stock
    // De esta manera evitamos seleccionar mas unidades de las disponibles
    if (Number(cantidad.value) < stock) {
      cantidad.value = Number(cantidad.value) + 1;
    }
  });

  // Validamos la cantidad cuando el usuario la modifica manualmente
  cantidad.addEventListener("change", () => {
    // Convertimos el valor ingresado a un numero
    // Utilizamos Math.trunc para eliminar la parte decimal
    let valor = Math.trunc(Number(cantidad.value));

    // Verificamos que el valor sea un numero finito y mayor o igual a 1
    // Si el valor no es valido, establecemos la cantidad en 1
    if (!Number.isFinite(valor) || valor < 1) {
      valor = 1;
    }

    // Si la cantidad ingresada supera el stock, utilizamos el stock como limite
    if (valor > stock) {
      valor = stock;
    }

    // Actualizamos el campo con la cantidad corregida
    cantidad.value = valor;
  });
}

// Ejecutamos la funcion al cargar el archivo
// Asi mostramos automaticamente el producto seleccionado desde el catalogo
cargarProducto();
