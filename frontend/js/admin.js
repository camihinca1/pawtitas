const mensajeAdmin = document.getElementById("mensajeAdmin");
const opcionesAdmin = document.querySelectorAll(".opcionAdmin");
const seccionesAdmin = document.querySelectorAll(".seccionAdmin");

// Verificamos que el usuario sea administrador
async function iniciarAdmin() {
  try {
    const sesion = await peticionAPI("auth.php");

    if (!sesion.autenticado) {
      window.location.href = "login.html";
      return;
    }

    if (sesion.usuario.rol !== "administrador") {
      window.location.href = "index.html";
      return;
    }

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

  document.getElementById("totalProductos").textContent =
    resumen.total_productos;

  document.getElementById("totalUnidades").textContent = resumen.total_unidades;

  document.getElementById("totalClientes").textContent = resumen.total_clientes;

  document.getElementById("totalPedidos").textContent = resumen.total_pedidos;

  document.getElementById("totalVentas").textContent = formatearPrecio(
    resumen.total_ventas,
  );

  renderizarAlertas(datos.alertas);
}

// Mostramos las alertas del inventario
function renderizarAlertas(alertas) {
  const listaAlertas = document.getElementById("listaAlertas");
  const cantidadAlertas = document.getElementById("cantidadAlertas");

  listaAlertas.innerHTML = "";

  cantidadAlertas.textContent =
    alertas.length + (alertas.length === 1 ? " alerta" : " alertas");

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

  alertas.forEach((producto) => {
    const alerta = document.createElement("article");
    const agotado = Number(producto.stock) === 0;

    alerta.className = "alertaStock";

    if (agotado) {
      alerta.classList.add("alertaAgotado");
    }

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

    listaAlertas.appendChild(alerta);
  });
}

// Cambiamos la seccion visible del panel
opcionesAdmin.forEach((opcion) => {
  opcion.addEventListener("click", async () => {
    opcionesAdmin.forEach((boton) => {
      boton.classList.remove("activa");
    });

    opcion.classList.add("activa");

    seccionesAdmin.forEach((seccion) => {
      seccion.hidden = seccion.id !== opcion.dataset.seccion;
    });
    try {
      mensajeAdmin.textContent = "";
      mensajeAdmin.className = "";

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

// Cerramos la sesion del administrador
document
  .getElementById("botonCerrarSesion")
  .addEventListener("click", async () => {
    try {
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

let productosAdmin = [];
let categoriasAdmin = [];

// Cargamos las categorias del inventario
async function cargarCategoriasAdmin() {
  categoriasAdmin = await peticionAPI("categorias.php");

  categoriaAdmin.innerHTML = '<option value="">Todas las categorías</option>';

  categoriasAdmin.forEach((categoria) => {
    const opcion = document.createElement("option");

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
  const busqueda = busquedaAdmin.value.trim().toLowerCase();
  const categoria = categoriaAdmin.value;

  const productosFiltrados = productosAdmin.filter((producto) => {
    const coincideNombre = producto.nombre.toLowerCase().includes(busqueda);

    const coincideCategoria =
      categoria === "" || Number(producto.id_categoria) === Number(categoria);

    return coincideNombre && coincideCategoria;
  });

  renderizarProductosAdmin(productosFiltrados);
}

// Mostramos los productos en la tabla
function renderizarProductosAdmin(productos) {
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

  productos.forEach((producto) => {
    const fila = document.createElement("tr");

    const categoria = categoriasAdmin.find(
      (categoria) =>
        Number(categoria.id_categoria) === Number(producto.id_categoria),
    );

    const nombreCategoria = categoria ? categoria.nombre : "Sin categoría";

    let estado = "Disponible";
    let claseEstado = "estadoDisponible";

    // Revisamos el estado del stock
    if (Number(producto.stock) === 0) {
      estado = "Agotado";
      claseEstado = "estadoAgotado";
    } else if (Number(producto.stock) <= Number(producto.stock_minimo)) {
      estado = "Stock bajo";
      claseEstado = "estadoStockBajo";
    }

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

    verificarImagen(fila.querySelector("img"));

    listaProductosAdmin.appendChild(fila);
  });
}

// Actualizamos la tabla al utilizar los filtros
busquedaAdmin.addEventListener("input", filtrarProductosAdmin);

categoriaAdmin.addEventListener("change", filtrarProductosAdmin);

const modalProducto = document.getElementById("modalProducto");

const formularioProducto = document.getElementById("formularioProducto");

const mensajeFormularioProducto = document.getElementById(
  "mensajeFormularioProducto",
);

const imagenProductoAdmin = document.getElementById("imagenProductoAdmin");

const vistaPreviaImagen = document.getElementById("vistaPreviaImagen");

const guardarProducto = document.getElementById("guardarProducto");

let guardandoProducto = false;

// Cargamos las categorias y mascotas del formulario
async function cargarOpcionesFormulario() {
  const selectCategoria = document.getElementById("categoriaProductoAdmin");

  selectCategoria.innerHTML = '<option value="">Seleccionar categoría</option>';

  categoriasAdmin.forEach((categoria) => {
    const opcion = document.createElement("option");

    opcion.value = categoria.id_categoria;
    opcion.textContent = categoria.nombre;

    selectCategoria.appendChild(opcion);
  });

  const mascotas = await peticionAPI("mascotas.php");

  const contenedorMascotas = document.getElementById("mascotasProductoAdmin");

  contenedorMascotas.innerHTML = "";

  mascotas.forEach((mascota) => {
    const etiqueta = document.createElement("label");

    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.name = "mascotasProducto";
    checkbox.value = mascota.id_mascota;

    etiqueta.appendChild(checkbox);

    etiqueta.appendChild(document.createTextNode(mascota.tipo));

    contenedorMascotas.appendChild(etiqueta);
  });
}

// Mostramos la imagen o la predeterminada
function actualizarVistaPrevia() {
  const imagen = imagenProductoAdmin.value.trim();

  if (/^https?:\/\//i.test(imagen)) {
    vistaPreviaImagen.src = imagen;
  } else {
    vistaPreviaImagen.src = "../img/productos/predeterminada.png";
  }
}

vistaPreviaImagen.addEventListener("error", () => {
  const predeterminada = "../img/productos/predeterminada.png";

  if (!vistaPreviaImagen.src.endsWith("/predeterminada.png")) {
    vistaPreviaImagen.src = predeterminada;
  }
});

imagenProductoAdmin.addEventListener("input", actualizarVistaPrevia);

// Abrimos el formulario para crear o editar
async function abrirFormularioProducto(id = null) {
  try {
    formularioProducto.reset();

    mensajeFormularioProducto.textContent = "";
    mensajeFormularioProducto.className = "";

    document.getElementById("idProductoAdmin").value = "";

    document.getElementById("tituloModalProducto").textContent =
      id === null ? "Nuevo producto" : "Editar producto";

    await cargarOpcionesFormulario();

    // Cargamos los datos si estamos editando
    if (id !== null) {
      const producto = await peticionAPI("productos.php?id=" + id);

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

      document.getElementById("vencimientoProductoAdmin").value =
        producto.fecha_vencimiento || "";

      imagenProductoAdmin.value =
        producto.imagen_url === "predeterminada.png"
          ? ""
          : producto.imagen_url || "";

      const mascotasSeleccionadas = producto.mascotas.map(Number);

      document
        .querySelectorAll('input[name="mascotasProducto"]')
        .forEach((checkbox) => {
          checkbox.checked = mascotasSeleccionadas.includes(
            Number(checkbox.value),
          );
        });
    }

    actualizarVistaPrevia();

    if (!modalProducto.open) {
      modalProducto.showModal();
    }
  } catch (error) {
    mensajeAdmin.textContent = error.message;
    mensajeAdmin.className = "mensajeError";
  }
}

// Cerramos el formulario
function cerrarFormularioProducto() {
  if (!guardandoProducto) {
    modalProducto.close();
  }
}

document
  .getElementById("cerrarModalProducto")
  .addEventListener("click", cerrarFormularioProducto);

document
  .getElementById("cancelarProducto")
  .addEventListener("click", cerrarFormularioProducto);

modalProducto.addEventListener("cancel", (evento) => {
  if (guardandoProducto) {
    evento.preventDefault();
  }
});

// Abrimos el formulario de un nuevo producto
document.getElementById("botonNuevoProducto").addEventListener("click", () => {
  abrirFormularioProducto();
});

// Detectamos el boton editar de cada producto
listaProductosAdmin.addEventListener("click", (evento) => {
  const boton = evento.target.closest(".botonEditar");

  if (boton) {
    abrirFormularioProducto(Number(boton.dataset.id));
  }
});

// Guardamos los datos del producto
formularioProducto.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  if (guardandoProducto) {
    return;
  }

  mensajeFormularioProducto.textContent = "";
  mensajeFormularioProducto.className = "";

  const id = document.getElementById("idProductoAdmin").value;

  const mascotas = Array.from(
    document.querySelectorAll('input[name="mascotasProducto"]:checked'),
  ).map((checkbox) => Number(checkbox.value));

  if (mascotas.length === 0) {
    mensajeFormularioProducto.textContent =
      "Selecciona al menos un tipo de mascota";

    mensajeFormularioProducto.className = "mensajeError";

    return;
  }

  // Recogemos los datos del formulario
  const datos = {
    nombre: document.getElementById("nombreProductoAdmin").value.trim(),

    descripcion: document
      .getElementById("descripcionProductoAdmin")
      .value.trim(),

    especificaciones: document
      .getElementById("especificacionesProductoAdmin")
      .value.trim(),

    precio: Number(document.getElementById("precioProductoAdmin").value),

    stock: Number(document.getElementById("stockProductoAdmin").value),

    stock_minimo: Number(
      document.getElementById("stockMinimoProductoAdmin").value,
    ),

    id_categoria: Number(
      document.getElementById("categoriaProductoAdmin").value,
    ),

    fecha_vencimiento:
      document.getElementById("vencimientoProductoAdmin").value || null,

    imagen_url: imagenProductoAdmin.value.trim(),

    mascotas: mascotas,
  };

  if (!datos.nombre || !datos.descripcion || !datos.especificaciones) {
    mensajeFormularioProducto.textContent =
      "Completa todos los campos obligatorios";

    mensajeFormularioProducto.className = "mensajeError";

    return;
  }

  guardandoProducto = true;
  guardarProducto.disabled = true;
  guardarProducto.textContent = "Guardando...";

  try {
    // Elegimos POST o PUT segun la operacion
    const ruta = id ? "productos.php?id=" + id : "productos.php";

    const metodo = id ? "PUT" : "POST";

    const respuesta = await peticionAPI(ruta, {
      method: metodo,

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(datos),
    });

    modalProducto.close();

    mensajeAdmin.textContent = respuesta.mensaje;
    mensajeAdmin.className = "mensajeExito";

    // Actualizamos el inventario y las estadisticas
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
    guardandoProducto = false;
    guardarProducto.disabled = false;
    guardarProducto.textContent = "Guardar producto";
  }
});
// Eliminamos el producto seleccionado
async function eliminarProductoAdmin(id) {
  const producto = productosAdmin.find(
    (producto) => Number(producto.id_producto) === id,
  );

  if (!producto) {
    return;
  }

  const confirmar = confirm(
    '¿Deseas eliminar el producto "' + producto.nombre + '"?',
  );

  if (!confirmar) {
    return;
  }

  mensajeAdmin.textContent = "";
  mensajeAdmin.className = "";

  try {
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

// Detectamos el boton eliminar de la tabla
listaProductosAdmin.addEventListener("click", async (evento) => {
  const boton = evento.target.closest(".botonEliminar");

  if (boton && !boton.disabled) {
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

let pedidosAdmin = [];

// Consultamos los pedidos de todos los clientes
async function cargarPedidosAdmin() {
  pedidosAdmin = await peticionAPI("pedidos.php");

  filtrarPedidosAdmin();
}

// Buscamos por cliente o numero de pedido
function filtrarPedidosAdmin() {
  const busqueda = busquedaPedidosAdmin.value.trim().toLowerCase();

  const pedidosFiltrados = pedidosAdmin.filter((pedido) => {
    const cliente = (pedido.nombre + " " + pedido.apellido).toLowerCase();

    const numeroPedido = String(pedido.id_pedido);

    return (
      cliente.includes(busqueda) ||
      numeroPedido.includes(busqueda.replace("#", ""))
    );
  });

  renderizarPedidosAdmin(pedidosFiltrados);
}

// Organizamos la fecha del pedido
function formatearFechaAdmin(fecha) {
  return new Date(fecha.replace(" ", "T")).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Mostramos los pedidos y sus productos
function renderizarPedidosAdmin(pedidos) {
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

  pedidos.forEach((pedido) => {
    const tarjeta = document.createElement("article");

    tarjeta.className = "tarjetaPedidoAdmin";

    // Generamos el detalle de los productos comprados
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

    listaPedidosAdmin.appendChild(tarjeta);
  });
}

busquedaPedidosAdmin.addEventListener("input", filtrarPedidosAdmin);
iniciarAdmin();
