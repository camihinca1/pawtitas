// Obtenemos los elementos del HTML por su ID o clase
const mensajeAdmin = document.getElementById("mensajeAdmin");
const opcionesAdmin = document.querySelectorAll(".opcionAdmin");
const seccionesAdmin = document.querySelectorAll(".seccionAdmin");

// Verificamos que el usuario sea administrador
async function iniciarAdmin() {
  try {
    // Esperamos la respuesta del backend sobre la sesion
    const sesion = await peticionAPI("auth.php");

    // Si no ha iniciado sesion lo enviamos al login
    if (!sesion.autenticado) {
      window.location.href = "login.html";
      return;
    }

    // Si no es administrador lo enviamos al catalogo
    if (sesion.usuario.rol !== "administrador") {
      window.location.href = "index.html";
      return;
    }

    // Cambiamos el texto visible con el nombre del administrador
    document.getElementById("bienvenidaAdmin").textContent =
      "¡Bienvenido, " + sesion.usuario.nombre + "!";

    document.getElementById("nombreAdmin").textContent = sesion.usuario.nombre;

    await cargarDashboard();
  } catch (error) {
    mensajeAdmin.textContent = error.message;
    mensajeAdmin.className = "mensajeError";
  }
}

// Consultamos las estadisticas de la tienda
async function cargarDashboard() {
  const datos = await peticionAPI("dashboard.php");
  const resumen = datos.resumen;

  // Mostramos los datos recibidos de la API
  document.getElementById("totalProductos").textContent =
    resumen.total_productos;

  document.getElementById("totalUnidades").textContent = resumen.total_unidades;

  document.getElementById("totalClientes").textContent = resumen.total_clientes;

  document.getElementById("totalPedidos").textContent = resumen.total_pedidos;

  // Mostramos las ventas en pesos colombianos
  document.getElementById("totalVentas").textContent = formatearPrecio(
    resumen.total_ventas,
  );

  renderizarAlertas(datos.alertas);
}

// Mostramos las alertas del inventario
function renderizarAlertas(alertas) {
  const listaAlertas = document.getElementById("listaAlertas");
  const cantidadAlertas = document.getElementById("cantidadAlertas");

  // Limpiamos las alertas anteriores para no repetirlas
  listaAlertas.innerHTML = "";

  // Usamos un ternario para mostrar alerta en singular o plural
  cantidadAlertas.textContent =
    alertas.length + (alertas.length === 1 ? " alerta" : " alertas");

  // toggle agrega o quita la clase dependiendo de la condicion
  cantidadAlertas.classList.toggle("sinPendientes", alertas.length === 0);

  // Mostramos un mensaje si el inventario esta al dia
  if (alertas.length === 0) {
    listaAlertas.innerHTML = `
            <div class="sinAlertas">

                <span>✓</span>

                <div>
                    <strong>Inventario al día</strong>
                    <p>No hay productos con stock bajo.</p>
                </div>

            </div>
        `;

    return;
  }

  // Recorremos el arreglo y creamos una tarjeta por cada alerta
  alertas.forEach((producto) => {
    const alerta = document.createElement("article");
    const agotado = Number(producto.stock) === 0;

    alerta.className = "alertaStock";

    // Cambiamos el estilo si el producto esta agotado
    if (agotado) {
      alerta.classList.add("alertaAgotado");
    }

    // Generamos el HTML con los datos de cada producto
    alerta.innerHTML = `
            <div class="infoAlerta">

                <strong>${escaparHTML(producto.nombre)}</strong>

                <span>
                    Stock actual: ${Number(producto.stock)}
                </span>

                <span>
                    Stock mínimo: ${Number(producto.stock_minimo)}
                </span>

            </div>

            <span class="estadoAlerta">
                ${agotado ? "Agotado" : "Stock bajo"}
            </span>
        `;

    // Agregamos la tarjeta al contenedor de alertas
    listaAlertas.appendChild(alerta);
  });
}

// Cambiamos la seccion visible del panel
opcionesAdmin.forEach((opcion) => {
  // Escuchamos el clic de cada opcion del menu
  opcion.addEventListener("click", async () => {
    // Quitamos la clase activa de todos los botones
    opcionesAdmin.forEach((boton) => {
      boton.classList.remove("activa");
    });

    // Agregamos la clase al boton seleccionado
    opcion.classList.add("activa");

    // dataset obtiene el atributo data-seccion del HTML
    // hidden oculta las secciones que no fueron seleccionadas
    seccionesAdmin.forEach((seccion) => {
      seccion.hidden = seccion.id !== opcion.dataset.seccion;
    });
    try {
      mensajeAdmin.textContent = "";
      mensajeAdmin.className = "";

      // Cargamos la informacion dependiendo de la seccion seleccionada
      if (opcion.dataset.seccion === "dashboard") {
        await cargarDashboard();
      } else if (opcion.dataset.seccion === "productos") {
        await cargarCategoriasAdmin();
        await cargarProductosAdmin();
      } else if (opcion.dataset.seccion === "pedidos") {
        await cargarPedidosAdmin();
      }
    } catch (error) {
      mensajeAdmin.textContent = error.message;
      mensajeAdmin.className = "mensajeError";
    }
  });
});

// Cerramos la sesion del administrador al hacer clic
document
  .getElementById("botonCerrarSesion")
  .addEventListener("click", async () => {
    try {
      // DELETE le indica a la API que debe cerrar la sesion
      await peticionAPI("auth.php", {
        method: "DELETE",
      });

      window.location.href = "login.html";
    } catch (error) {
      mensajeAdmin.textContent = error.message;
      mensajeAdmin.className = "mensajeError";
    }
  });

const listaProductosAdmin = document.getElementById("listaProductosAdmin");

const busquedaAdmin = document.getElementById("busquedaAdmin");

const categoriaAdmin = document.getElementById("categoriaAdmin");

// Arreglos donde guardamos los datos recibidos del backend
let productosAdmin = [];
let categoriasAdmin = [];

// Cargamos las categorias del inventario
async function cargarCategoriasAdmin() {
  categoriasAdmin = await peticionAPI("categorias.php");

  // Reiniciamos el selector para evitar categorias repetidas
  categoriaAdmin.innerHTML = '<option value="">Todas las categorías</option>';

  // Creamos una opcion por cada categoria recibida
  categoriasAdmin.forEach((categoria) => {
    const opcion = document.createElement("option");

    // value guarda el ID y textContent muestra el nombre
    opcion.value = categoria.id_categoria;
    opcion.textContent = categoria.nombre;

    categoriaAdmin.appendChild(opcion);
  });
}

// Consultamos los productos de la base de datos
async function cargarProductosAdmin() {
  productosAdmin = await peticionAPI("productos.php");

  filtrarProductosAdmin();
}

// Filtramos por nombre y categoria
function filtrarProductosAdmin() {
  // Quitamos espacios y pasamos el texto a minusculas
  const busqueda = busquedaAdmin.value.trim().toLowerCase();
  const categoria = categoriaAdmin.value;

  // filter devuelve un nuevo arreglo con los productos que cumplen las condiciones
  const productosFiltrados = productosAdmin.filter((producto) => {
    // includes verifica si el nombre contiene el texto buscado
    const coincideNombre = producto.nombre.toLowerCase().includes(busqueda);

    // Si no seleccionamos una categoria se aceptan todas
    const coincideCategoria =
      categoria === "" || Number(producto.id_categoria) === Number(categoria);

    // El producto debe cumplir ambas condiciones
    return coincideNombre && coincideCategoria;
  });

  renderizarProductosAdmin(productosFiltrados);
}

// Mostramos los productos en la tabla
function renderizarProductosAdmin(productos) {
  // Limpiamos la tabla antes de generar las filas nuevas
  listaProductosAdmin.innerHTML = "";

  document.getElementById("cantidadProductosAdmin").textContent =
    "Productos encontrados: " + productos.length;

  if (productos.length === 0) {
    listaProductosAdmin.innerHTML = `
            <tr>
                <td colspan="7" class="tablaVacia">
                    No se encontraron productos.
                </td>
            </tr>
        `;

    return;
  }

  // Creamos una fila de la tabla por cada producto
  productos.forEach((producto) => {
    const fila = document.createElement("tr");

    // find busca la categoria que corresponde al producto
    const categoria = categoriasAdmin.find(
      (categoria) =>
        Number(categoria.id_categoria) === Number(producto.id_categoria),
    );

    // Si no encontramos la categoria mostramos un texto alternativo
    const nombreCategoria = categoria ? categoria.nombre : "Sin categoría";

    let estado = "Disponible";
    let claseEstado = "estadoDisponible";

    // Revisamos el estado del stock y asignamos su clase CSS
    if (Number(producto.stock) === 0) {
      estado = "Agotado";
      claseEstado = "estadoAgotado";
    } else if (Number(producto.stock) <= Number(producto.stock_minimo)) {
      estado = "Stock bajo";
      claseEstado = "estadoStockBajo";
    }

    // Usamos comillas invertidas para generar HTML e insertar variables con ${}
    fila.innerHTML = `
            <td>
                <div class="productoTabla">

                    <img src="${escaparHTML(obtenerImagen(producto.imagen_url))}"
                         alt="${escaparHTML(producto.nombre)}">

                    <strong>
                        ${escaparHTML(producto.nombre)}
                    </strong>

                </div>
            </td>

            <td>${escaparHTML(nombreCategoria)}</td>

            <td>${formatearPrecio(producto.precio)}</td>

            <td>${Number(producto.stock)}</td>

            <td>${Number(producto.stock_minimo)}</td>

            <td>
                <span class="estadoProducto ${claseEstado}">
                    ${estado}
                </span>
            </td>

            <td>
                <div class="accionesProducto">

                    <button class="botonEditar"
                            data-id="${Number(producto.id_producto)}">
                        Editar
                    </button>

                    <button class="botonEliminar"
                            data-id="${Number(producto.id_producto)}">
                        Eliminar
                    </button>

                </div>
            </td>
        `;

    // Buscamos la imagen de la fila y verificamos que cargue
    verificarImagen(fila.querySelector("img"));

    listaProductosAdmin.appendChild(fila);
  });
}

// input detecta los cambios mientras escribimos
busquedaAdmin.addEventListener("input", filtrarProductosAdmin);

// change detecta cuando seleccionamos otra categoria
categoriaAdmin.addEventListener("change", filtrarProductosAdmin);

// Obtenemos los elementos del formulario de productos
const modalProducto = document.getElementById("modalProducto");

const formularioProducto = document.getElementById("formularioProducto");

const mensajeFormularioProducto = document.getElementById(
  "mensajeFormularioProducto",
);

const imagenProductoAdmin = document.getElementById("imagenProductoAdmin");

const vistaPreviaImagen = document.getElementById("vistaPreviaImagen");

const guardarProducto = document.getElementById("guardarProducto");

// Controlamos si hay un producto que se esta guardando
let guardandoProducto = false;

// Cargamos las categorias y mascotas del formulario
async function cargarOpcionesFormulario() {
  const selectCategoria = document.getElementById("categoriaProductoAdmin");

  selectCategoria.innerHTML = '<option value="">Seleccionar categoría</option>';

  // Creamos las opciones con las categorias que ya tenemos cargadas
  categoriasAdmin.forEach((categoria) => {
    const opcion = document.createElement("option");

    opcion.value = categoria.id_categoria;
    opcion.textContent = categoria.nombre;

    selectCategoria.appendChild(opcion);
  });

  const mascotas = await peticionAPI("mascotas.php");

  const contenedorMascotas = document.getElementById("mascotasProductoAdmin");

  contenedorMascotas.innerHTML = "";

  // Creamos un checkbox por cada tipo de mascota
  mascotas.forEach((mascota) => {
    const etiqueta = document.createElement("label");

    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.name = "mascotasProducto";
    checkbox.value = mascota.id_mascota;

    etiqueta.appendChild(checkbox);

    // Agregamos el nombre de la mascota al lado del checkbox
    etiqueta.appendChild(document.createTextNode(mascota.tipo));

    contenedorMascotas.appendChild(etiqueta);
  });
}

// Mostramos la imagen o la predeterminada
function actualizarVistaPrevia() {
  const imagen = imagenProductoAdmin.value.trim();

  // La expresion regular verifica si la URL comienza por HTTP o HTTPS
  if (/^https?:\/\//i.test(imagen)) {
    vistaPreviaImagen.src = imagen;
  } else {
    vistaPreviaImagen.src = "../img/productos/predeterminada.png";
  }
}

// Escuchamos el error de carga de la imagen
vistaPreviaImagen.addEventListener("error", () => {
  const predeterminada = "../img/productos/predeterminada.png";

  // endsWith verifica como termina la ruta para evitar repetir el error
  if (!vistaPreviaImagen.src.endsWith("/predeterminada.png")) {
    vistaPreviaImagen.src = predeterminada;
  }
});

// Actualizamos la vista previa mientras se escribe la URL
imagenProductoAdmin.addEventListener("input", actualizarVistaPrevia);

// Abrimos el mismo formulario para crear o editar
async function abrirFormularioProducto(id = null) {
  try {
    // reset limpia los campos del formulario
    formularioProducto.reset();

    mensajeFormularioProducto.textContent = "";
    mensajeFormularioProducto.className = "";

    document.getElementById("idProductoAdmin").value = "";

    // Cambiamos el titulo dependiendo de si recibimos un ID
    document.getElementById("tituloModalProducto").textContent =
      id === null ? "Nuevo producto" : "Editar producto";

    await cargarOpcionesFormulario();

    // Si recibimos un ID consultamos los datos del producto
    if (id !== null) {
      const producto = await peticionAPI("productos.php?id=" + id);

      // Llenamos el formulario con los datos actuales del producto
      document.getElementById("idProductoAdmin").value = producto.id_producto;

      document.getElementById("nombreProductoAdmin").value = producto.nombre;

      document.getElementById("categoriaProductoAdmin").value =
        producto.id_categoria;

      document.getElementById("descripcionProductoAdmin").value =
        producto.descripcion;

      document.getElementById("especificacionesProductoAdmin").value =
        producto.especificaciones;

      document.getElementById("precioProductoAdmin").value = producto.precio;

      document.getElementById("stockProductoAdmin").value = producto.stock;

      document.getElementById("stockMinimoProductoAdmin").value =
        producto.stock_minimo;

      // Si no hay fecha de vencimiento dejamos el campo vacio
      document.getElementById("vencimientoProductoAdmin").value =
        producto.fecha_vencimiento || "";

      imagenProductoAdmin.value =
        producto.imagen_url === "predeterminada.png"
          ? ""
          : producto.imagen_url || "";

      // map convierte todos los IDs de las mascotas a numeros
      const mascotasSeleccionadas = producto.mascotas.map(Number);

      // Marcamos los checkbox de las mascotas asociadas al producto
      document
        .querySelectorAll('input[name="mascotasProducto"]')
        .forEach((checkbox) => {
          // includes verifica si el ID esta dentro del arreglo
          checkbox.checked = mascotasSeleccionadas.includes(
            Number(checkbox.value),
          );
        });
    }

    actualizarVistaPrevia();

    // Abrimos el modal si todavia no esta abierto
    if (!modalProducto.open) {
      modalProducto.showModal();
    }
  } catch (error) {
    mensajeAdmin.textContent = error.message;
    mensajeAdmin.className = "mensajeError";
  }
}

// Cerramos el formulario solo si no se esta guardando
function cerrarFormularioProducto() {
  if (!guardandoProducto) {
    modalProducto.close();
  }
}

// Escuchamos los botones de cerrar y cancelar
document
  .getElementById("cerrarModalProducto")
  .addEventListener("click", cerrarFormularioProducto);

document
  .getElementById("cancelarProducto")
  .addEventListener("click", cerrarFormularioProducto);

// Evitamos cerrar el modal con Escape mientras se guarda
modalProducto.addEventListener("cancel", (evento) => {
  if (guardandoProducto) {
    evento.preventDefault();
  }
});

// Abrimos el formulario sin ID para crear un nuevo producto
document.getElementById("botonNuevoProducto").addEventListener("click", () => {
  abrirFormularioProducto();
});

// Escuchamos los clics desde la tabla para detectar el boton editar
listaProductosAdmin.addEventListener("click", (evento) => {
  // closest busca el boton editar mas cercano al elemento del clic
  const boton = evento.target.closest(".botonEditar");

  if (boton) {
    // dataset.id obtiene el ID guardado en el atributo data-id
    abrirFormularioProducto(Number(boton.dataset.id));
  }
});

// Guardamos los datos cuando se envia el formulario
formularioProducto.addEventListener("submit", async (evento) => {
  // Evitamos que el formulario recargue la pagina
  evento.preventDefault();

  // Evitamos que se envie nuevamente mientras se esta guardando
  if (guardandoProducto) {
    return;
  }

  mensajeFormularioProducto.textContent = "";
  mensajeFormularioProducto.className = "";

  const id = document.getElementById("idProductoAdmin").value;

  // Array.from convierte los elementos seleccionados en un arreglo
  // map obtiene el ID de cada checkbox marcado y lo convierte a numero
  const mascotas = Array.from(
    document.querySelectorAll('input[name="mascotasProducto"]:checked'),
  ).map((checkbox) => Number(checkbox.value));

  // Validamos que se seleccione al menos una mascota
  if (mascotas.length === 0) {
    mensajeFormularioProducto.textContent =
      "Selecciona al menos un tipo de mascota";

    mensajeFormularioProducto.className = "mensajeError";

    return;
  }

  // Recogemos los datos del formulario en un objeto
  const datos = {
    nombre: document.getElementById("nombreProductoAdmin").value.trim(),

    descripcion: document
      .getElementById("descripcionProductoAdmin")
      .value.trim(),

    especificaciones: document
      .getElementById("especificacionesProductoAdmin")
      .value.trim(),

    // Convertimos los campos numericos porque value devuelve texto
    precio: Number(document.getElementById("precioProductoAdmin").value),

    stock: Number(document.getElementById("stockProductoAdmin").value),

    stock_minimo: Number(
      document.getElementById("stockMinimoProductoAdmin").value,
    ),

    id_categoria: Number(
      document.getElementById("categoriaProductoAdmin").value,
    ),

    // Si no se selecciona una fecha enviamos null
    fecha_vencimiento:
      document.getElementById("vencimientoProductoAdmin").value || null,

    imagen_url: imagenProductoAdmin.value.trim(),

    mascotas: mascotas,
  };

  // Verificamos que los campos de texto obligatorios esten completos
  if (!datos.nombre || !datos.descripcion || !datos.especificaciones) {
    mensajeFormularioProducto.textContent =
      "Completa todos los campos obligatorios";

    mensajeFormularioProducto.className = "mensajeError";

    return;
  }

  // Deshabilitamos el boton para evitar envios repetidos
  guardandoProducto = true;
  guardarProducto.disabled = true;
  guardarProducto.textContent = "Guardando...";

  try {
    // Si existe un ID usamos PUT para editar, si no usamos POST para crear
    const ruta = id ? "productos.php?id=" + id : "productos.php";

    const metodo = id ? "PUT" : "POST";

    // Enviamos la peticion al backend con el metodo correspondiente
    const respuesta = await peticionAPI(ruta, {
      method: metodo,

      // Indicamos que los datos enviados estan en formato JSON
      headers: {
        "Content-Type": "application/json",
      },

      // stringify convierte el objeto de JavaScript a JSON
      body: JSON.stringify(datos),
    });

    modalProducto.close();

    mensajeAdmin.textContent = respuesta.mensaje;
    mensajeAdmin.className = "mensajeExito";

    // Volvemos a consultar el inventario y las estadisticas
    try {
      await cargarProductosAdmin();
      await cargarDashboard();
    } catch (error) {
      mensajeAdmin.textContent =
        "Producto guardado. Recarga la página para actualizar los datos.";
    }
  } catch (error) {
    mensajeFormularioProducto.textContent = error.message;
    mensajeFormularioProducto.className = "mensajeError";
  } finally {
    // finally se ejecuta tanto si se guarda correctamente como si ocurre un error
    guardandoProducto = false;
    guardarProducto.disabled = false;
    guardarProducto.textContent = "Guardar producto";
  }
});

// Eliminamos el producto seleccionado
async function eliminarProductoAdmin(id) {
  // Buscamos el producto dentro del arreglo por su ID
  const producto = productosAdmin.find(
    (producto) => Number(producto.id_producto) === id,
  );

  if (!producto) {
    return;
  }

  // confirm devuelve true si el usuario acepta y false si cancela
  const confirmar = confirm(
    '¿Deseas eliminar el producto "' + producto.nombre + '"?',
  );

  if (!confirmar) {
    return;
  }

  mensajeAdmin.textContent = "";
  mensajeAdmin.className = "";

  try {
    // Enviamos una peticion DELETE con el ID del producto
    const respuesta = await peticionAPI("productos.php?id=" + id, {
      method: "DELETE",
    });

    mensajeAdmin.textContent = respuesta.mensaje;
    mensajeAdmin.className = "mensajeExito";

    // Actualizamos los productos y las estadisticas
    try {
      await cargarProductosAdmin();
      await cargarDashboard();
    } catch (error) {
      mensajeAdmin.textContent =
        "Producto eliminado. Recarga la página para actualizar los datos.";
    }
  } catch (error) {
    mensajeAdmin.textContent = error.message;
    mensajeAdmin.className = "mensajeError";
  }
}

// Detectamos el boton eliminar desde el contenedor de la tabla
listaProductosAdmin.addEventListener("click", async (evento) => {
  const boton = evento.target.closest(".botonEliminar");

  if (boton && !boton.disabled) {
    // Deshabilitamos el boton mientras se realiza la peticion
    boton.disabled = true;

    try {
      await eliminarProductoAdmin(Number(boton.dataset.id));
    } finally {
      boton.disabled = false;
    }
  }
});

const listaPedidosAdmin = document.getElementById("listaPedidosAdmin");

const busquedaPedidosAdmin = document.getElementById("busquedaPedidosAdmin");

// Guardamos los pedidos recibidos del backend
let pedidosAdmin = [];

// Consultamos los pedidos de todos los clientes
async function cargarPedidosAdmin() {
  pedidosAdmin = await peticionAPI("pedidos.php");

  filtrarPedidosAdmin();
}

// Buscamos por cliente o numero de pedido
function filtrarPedidosAdmin() {
  // Pasamos la busqueda a minusculas y quitamos los espacios de los extremos
  const busqueda = busquedaPedidosAdmin.value.trim().toLowerCase();

  // filter devuelve los pedidos que coinciden con la busqueda
  const pedidosFiltrados = pedidosAdmin.filter((pedido) => {
    const cliente = (pedido.nombre + " " + pedido.apellido).toLowerCase();

    // Convertimos el ID a texto para poder utilizar includes
    const numeroPedido = String(pedido.id_pedido);

    // Buscamos por nombre o por numero de pedido quitando el simbolo #
    return (
      cliente.includes(busqueda) ||
      numeroPedido.includes(busqueda.replace("#", ""))
    );
  });

  renderizarPedidosAdmin(pedidosFiltrados);
}

// Organizamos la fecha del pedido
function formatearFechaAdmin(fecha) {
  // Creamos un objeto Date y mostramos la fecha con el formato de Colombia
  return new Date(fecha.replace(" ", "T")).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Mostramos los pedidos y sus productos
function renderizarPedidosAdmin(pedidos) {
  // Limpiamos los pedidos anteriores
  listaPedidosAdmin.innerHTML = "";

  document.getElementById("cantidadPedidosAdmin").textContent =
    "Pedidos encontrados: " + pedidos.length;

  if (pedidos.length === 0) {
    listaPedidosAdmin.innerHTML = `
            <div class="pedidosVaciosAdmin">
                No se encontraron pedidos.
            </div>
        `;

    return;
  }

  // Creamos una tarjeta por cada pedido
  pedidos.forEach((pedido) => {
    const tarjeta = document.createElement("article");

    tarjeta.className = "tarjetaPedidoAdmin";

    // map transforma cada producto en un bloque de HTML
    // join une todos los bloques en una sola cadena sin separadores
    const detalles = pedido.productos
      .map((producto) => {
        const cantidad = Number(producto.cantidad);

        return `
                <div class="detalleProductoAdmin">

                    <div>

                        <h4>
                            ${escaparHTML(producto.nombre)}
                        </h4>

                        <p>
                            ${cantidad}
                            ${cantidad === 1 ? "unidad" : "unidades"}
                            × ${formatearPrecio(producto.precio_unitario)}
                        </p>

                    </div>

                    <strong>
                        ${formatearPrecio(producto.subtotal)}
                    </strong>

                </div>
            `;
      })
      .join("");

    // Generamos el HTML con los datos del pedido y sus productos
    tarjeta.innerHTML = `

            <div class="encabezadoPedidoAdmin">

                <div>

                    <h3>Pedido #${Number(pedido.id_pedido)}</h3>

                    <p>
                        Cliente: ${escaparHTML(pedido.nombre)}
                        ${escaparHTML(pedido.apellido)}
                    </p>

                    <p>
                        ${formatearFechaAdmin(pedido.fecha_pedido)}
                    </p>

                </div>

                <span class="totalPedidoAdmin">
                    ${formatearPrecio(pedido.total)}
                </span>

            </div>

            <div class="detallesPedidoAdmin">

                ${detalles}

            </div>
        `;

    // Agregamos la tarjeta al contenedor de pedidos
    listaPedidosAdmin.appendChild(tarjeta);
  });
}

// Actualizamos los pedidos mientras se escribe en el buscador
busquedaPedidosAdmin.addEventListener("input", filtrarPedidosAdmin);

// Ejecutamos la funcion que verifica la sesion e inicia el panel
iniciarAdmin();
