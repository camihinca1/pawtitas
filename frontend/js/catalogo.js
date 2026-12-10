// Obtenemos los elementos del HTML mediante su ID
const listaProductos = document.getElementById("listaProductos");
const mensajeCatalogo = document.getElementById("mensajeCatalogo");

const busqueda = document.getElementById("busqueda");
const categoria = document.getElementById("categoria");
const mascota = document.getElementById("mascota");

// Arreglo donde guardamos los productos recibidos del backend
let productos = [];

// Contador para identificar cada consulta realizada
let numeroConsulta = 0;

// Carga las categorias desde el backend
async function cargarCategorias() {
  const categorias = await peticionAPI("categorias.php");

  // Recorremos las categorias con forEach y creamos una opcion por cada una
  categorias.forEach((c) => {
    const opcion = document.createElement("option");

    // value guarda el ID y textContent muestra el nombre
    opcion.value = c.id_categoria;
    opcion.textContent = c.nombre;

    // Agregamos la opcion al selector de categorias
    categoria.appendChild(opcion);
  });
}

// Carga los tipos de mascotas
async function cargarMascotas() {
  const mascotas = await peticionAPI("mascotas.php");

  // Creamos las opciones del selector con las mascotas recibidas
  mascotas.forEach((m) => {
    const opcion = document.createElement("option");

    opcion.value = m.id_mascota;
    opcion.textContent = m.tipo;

    mascota.appendChild(opcion);
  });
}

// Consulta los productos segun los filtros
async function cargarProductos() {
  // Incrementamos el contador y guardamos el numero de la consulta actual
  const consultaActual = ++numeroConsulta;

  mensajeCatalogo.textContent = "Cargando productos...";

  try {
    // URLSearchParams permite construir los parametros de la URL
    const parametros = new URLSearchParams();

    // trim elimina los espacios al principio y al final de la busqueda
    // set agrega el parametro si el campo tiene un valor
    if (busqueda.value.trim()) {
      parametros.set("busqueda", busqueda.value.trim());
    }

    if (categoria.value) {
      parametros.set("categoria", categoria.value);
    }

    if (mascota.value) {
      parametros.set("mascota", mascota.value);
    }

    // toString convierte los parametros a texto para enviarlos por GET
    const datos = await peticionAPI("productos.php?" + parametros.toString());

    // Evitamos mostrar resultados de una consulta anterior que llegue tarde
    if (consultaActual !== numeroConsulta) {
      return;
    }

    // Guardamos los productos recibidos y los mostramos en el catalogo
    productos = datos;
    renderizarProductos();
  } catch (error) {
    // Mostramos el error solo si pertenece a la consulta mas reciente
    if (consultaActual === numeroConsulta) {
      listaProductos.innerHTML = "";
      mensajeCatalogo.textContent = error.message;
    }
  }
}

// Muestra los productos en el catalogo
function renderizarProductos() {
  // Limpiamos el contenido anterior para evitar productos repetidos
  listaProductos.innerHTML = "";

  // length indica la cantidad de elementos del arreglo
  if (productos.length === 0) {
    mensajeCatalogo.textContent = "No encontramos productos";
    return;
  }

  mensajeCatalogo.textContent = "";

  // Recorremos los productos y creamos una tarjeta por cada uno
  productos.forEach((producto) => {
    const tarjeta = document.createElement("article");

    // Asignamos la clase CSS que contiene los estilos de la tarjeta
    tarjeta.className = "tarjetaProducto";

    // Number convierte los valores a numeros
    // Disponible guarda un booleano dependiendo del stock
    const disponible = Number(producto.stock) > 0;
    const id = Number(producto.id_producto);

    // Generamos el HTML dinamicamente usando comillas invertidas y ${}
    // escaparHTML evita que los datos se interpreten como codigo HTML
    // Usamos ternarios para mostrar la disponibilidad y deshabilitar el boton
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

    // querySelector busca la imagen dentro de la tarjeta
    verificarImagen(tarjeta.querySelector("img"));

    // appendChild agrega la tarjeta al contenedor del catalogo
    listaProductos.appendChild(tarjeta);
  });
}

// Escuchamos los cambios en los filtros para actualizar los productos
// input se ejecuta mientras el usuario escribe
busqueda.addEventListener("input", cargarProductos);

// change se ejecuta cuando se selecciona otra opcion
categoria.addEventListener("change", cargarProductos);

mascota.addEventListener("change", cargarProductos);

// Limpia todos los filtros al hacer clic
document
  .getElementById("limpiarFiltros")
  .addEventListener("click", function () {
    // Dejamos vacios los valores de los filtros
    busqueda.value = "";
    categoria.value = "";
    mascota.value = "";

    // Consultamos nuevamente los productos sin filtros
    cargarProductos();
  });

// Filtra desde las tarjetas de perros y gatos
// querySelectorAll obtiene todos los elementos que tienen esa clase
document.querySelectorAll(".tarjetaMascota").forEach((boton) => {
  // Agregamos un listener a cada tarjeta de mascota
  boton.addEventListener("click", function () {
    // dataset obtiene el valor del atributo data-mascota del HTML
    mascota.value = boton.dataset.mascota;

    cargarProductos();

    // Desplazamos la pagina suavemente hasta el catalogo
    document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" });
  });
});

// Carga la informacion inicial
async function iniciarCatalogo() {
  try {
    // Usamos await para esperar que termine cada consulta antes de continuar
    await cargarCategorias();
    await cargarMascotas();
    await cargarProductos();
  } catch (error) {
    mensajeCatalogo.textContent = error.message;
  }

  // Escuchamos los clics desde el contenedor de productos
  // Esto permite manejar los botones que se crean dinamicamente
  listaProductos.addEventListener("click", (event) => {
    // event.target indica donde se hizo clic
    // closest busca el boton mas cercano que tenga el atributo data-id
    const boton = event.target.closest("button[data-id]");

    // Si el clic no corresponde a un boton terminamos la funcion
    if (!boton) {
      return;
    }

    // Obtenemos el ID del producto desde el atributo data-id
    const id = Number(boton.dataset.id);

    // find busca el primer producto que coincide con el ID seleccionado
    const producto = productos.find((item) => Number(item.id_producto) === id);

    // Si no encontramos el producto no continuamos
    if (!producto) {
      return;
    }

    try {
      // Llamamos a la funcion de gestionCarrito.js
      agregarAlCarrito(producto);

      alert("Producto agregado al carrito");
    } catch (error) {
      // Mostramos el mensaje si ocurre un error al agregar el producto
      alert(error.message);
    }
  });
}

// Ejecutamos la funcion para iniciar el catalogo al entrar a la pagina
iniciarCatalogo();
