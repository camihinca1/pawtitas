const listaProductos = document.getElementById("listaProductos");
const mensajeCatalogo = document.getElementById("mensajeCatalogo");

const busqueda = document.getElementById("busqueda");
const categoria = document.getElementById("categoria");
const mascota = document.getElementById("mascota");

let productos = [];
let numeroConsulta = 0;

// Carga las categorias desde el backend
async function cargarCategorias() {
  const categorias = await peticionAPI("categorias.php");

  categorias.forEach((c) => {
    const opcion = document.createElement("option");

    opcion.value = c.id_categoria;
    opcion.textContent = c.nombre;

    categoria.appendChild(opcion);
  });
}

// Carga los tipos de mascotas
async function cargarMascotas() {
  const mascotas = await peticionAPI("mascotas.php");

  mascotas.forEach((m) => {
    const opcion = document.createElement("option");

    opcion.value = m.id_mascota;
    opcion.textContent = m.tipo;

    mascota.appendChild(opcion);
  });
}

// Consulta los productos segun los filtros
async function cargarProductos() {
  const consultaActual = ++numeroConsulta;

  mensajeCatalogo.textContent = "Cargando productos...";

  try {
    const parametros = new URLSearchParams();

    if (busqueda.value.trim()) {
      parametros.set("busqueda", busqueda.value.trim());
    }

    if (categoria.value) {
      parametros.set("categoria", categoria.value);
    }

    if (mascota.value) {
      parametros.set("mascota", mascota.value);
    }

    const datos = await peticionAPI("productos.php?" + parametros.toString());

    // Evita mostrar resultados de una consulta anterior
    if (consultaActual !== numeroConsulta) {
      return;
    }

    productos = datos;
    renderizarProductos();
  } catch (error) {
    if (consultaActual === numeroConsulta) {
      listaProductos.innerHTML = "";
      mensajeCatalogo.textContent = error.message;
    }
  }
}

// Muestra los productos en el catalogo
function renderizarProductos() {
  listaProductos.innerHTML = "";

  if (productos.length === 0) {
    mensajeCatalogo.textContent = "No encontramos productos";
    return;
  }

  mensajeCatalogo.textContent = "";

  productos.forEach((producto) => {
    const tarjeta = document.createElement("article");

    tarjeta.className = "tarjetaProducto";

    const disponible = Number(producto.stock) > 0;
    const id = Number(producto.id_producto);

    tarjeta.innerHTML = `
            <img src="${escaparHTML(obtenerImagen(producto.imagen_url))}"
                 alt="${escaparHTML(producto.nombre)}"
                 loading="lazy">

            <div class="infoProducto">

                <h3>${escaparHTML(producto.nombre)}</h3>

                <p>${escaparHTML(producto.descripcion)}</p>

                <span class="precio">
                    ${formatearPrecio(producto.precio)}
                </span>

                ${
                  disponible
                    ? "<p>Disponible</p>"
                    : '<p class="agotado">Agotado</p>'
                }

                <div class="accionesProducto">

                    <a href="producto.html?id=${id}"
                       class="botonSecundario">
                        Ver detalles
                    </a>

                    <button type="button"
                            class="botonPrincipal"
                            data-id="${id}"
                            ${disponible ? "" : "disabled"}>
                        Agregar al carrito
                    </button>

                </div>

            </div>
        `;
    verificarImagen(tarjeta.querySelector("img"));
    listaProductos.appendChild(tarjeta);
  });
}

// Eventos de los filtros
busqueda.addEventListener("input", cargarProductos);

categoria.addEventListener("change", cargarProductos);

mascota.addEventListener("change", cargarProductos);

// Limpia todos los filtros
document
  .getElementById("limpiarFiltros")
  .addEventListener("click", function () {
    busqueda.value = "";
    categoria.value = "";
    mascota.value = "";

    cargarProductos();
  });

// Filtra desde las tarjetas de perros y gatos
document.querySelectorAll(".tarjetaMascota").forEach((boton) => {
  boton.addEventListener("click", function () {
    mascota.value = boton.dataset.mascota;

    cargarProductos();

    document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" });
  });
});

// Carga la informacion inicial
async function iniciarCatalogo() {
  try {
    await cargarCategorias();
    await cargarMascotas();
    await cargarProductos();
  } catch (error) {
    mensajeCatalogo.textContent = error.message;
  }
  // Detectamos cuando se agrega un producto al carrito
  listaProductos.addEventListener("click", (event) => {
    const boton = event.target.closest("button[data-id]");

    if (!boton) {
      return;
    }

    const id = Number(boton.dataset.id);

    // Buscamos el producto seleccionado
    const producto = productos.find((item) => Number(item.id_producto) === id);

    if (!producto) {
      return;
    }

    try {
      agregarAlCarrito(producto);

      alert("Producto agregado al carrito");
    } catch (error) {
      alert(error.message);
    }
  });
}

iniciarCatalogo();
