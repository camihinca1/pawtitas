// Obtenemos los elementos del HTML
const listaCarrito = document.getElementById('listaCarrito');
const mensajeCarrito = document.getElementById('mensajeCarrito');
const botonVaciar = document.getElementById('vaciarCarrito');
const botonFinalizar = document.getElementById('finalizarCompra');

// Mostramos los productos guardados en el carrito
function renderizarCarrito() {

    const carrito = obtenerCarrito();

    listaCarrito.innerHTML = '';

    // Verificamos si el carrito esta vacio
    if (carrito.length === 0) {

        listaCarrito.innerHTML = `
            <div class="carritoVacio">
                <span>🐾</span>
                <h2>Tu carrito está vacío</h2>
                <p>Encuentra algo especial para tu mascota.</p>
                <a href="index.html#catalogo" class="botonPrincipal">
                    Explorar productos
                </a>
            </div>
        `;
    }

    // Creamos una tarjeta por cada producto
    carrito.forEach(producto => {

        const tarjeta = document.createElement('article');

        tarjeta.className = 'productoCarrito';

        const subtotal = producto.precio * producto.cantidad;
        const id = Number(producto.id_producto);

        tarjeta.innerHTML = `

            <!-- Imagen del producto -->
            <img
                src="${escaparHTML(obtenerImagen(producto.imagen_url))}"
                alt="${escaparHTML(producto.nombre)}"
            >

            <!-- Informacion y cantidad -->
            <div class="infoCarrito">

                <a href="producto.html?id=${id}">
                    <h3>${escaparHTML(producto.nombre)}</h3>
                </a>

                <p>${formatearPrecio(producto.precio)} c/u</p>

                <div class="controlCantidad">

                    <button type="button"
                        data-id="${id}"
                        data-accion="disminuir"
                        aria-label="Disminuir cantidad"
                        ${producto.cantidad <= 1 ? 'disabled' : ''}>
                        −
                    </button>

                    <span class="cantidadActual">
                        ${producto.cantidad}
                    </span>

                    <button type="button"
                        data-id="${id}"
                        data-accion="aumentar"
                        aria-label="Aumentar cantidad"
                        ${producto.cantidad >= producto.stock ? 'disabled' : ''}>
                        +
                    </button>

                </div>

            </div>

            <!-- Subtotal y opcion de eliminar -->
            <div class="accionesCarrito">

                <span class="precio">
                    ${formatearPrecio(subtotal)}
                </span>

                <button type="button"
                    class="botonEliminar"
                    data-id="${id}"
                    data-accion="eliminar">
                    Eliminar
                </button>

            </div>
        `;

        // Verificamos que la imagen cargue correctamente
        verificarImagen(tarjeta.querySelector('img'));

        listaCarrito.appendChild(tarjeta);
    });

    actualizarResumen(carrito);

    // Deshabilitamos las acciones si no hay productos
    botonVaciar.hidden = carrito.length === 0;
    botonFinalizar.disabled = carrito.length === 0;
}

// Calculamos las unidades y el precio total
function actualizarResumen(carrito) {

    const unidades = carrito.reduce(
        (suma, producto) => suma + producto.cantidad, 0
    );

    const total = carrito.reduce(
        (suma, producto) =>
            suma + producto.precio * producto.cantidad, 0
    );

    document.getElementById('totalUnidades').textContent = unidades;

    document.getElementById('subtotalCarrito').textContent =
        formatearPrecio(total);

    document.getElementById('totalCarrito').textContent =
        formatearPrecio(total);
}

// Modificamos la cantidad de un producto
function cambiarCantidad(id, cambio) {

    const carrito = obtenerCarrito();

    const producto = carrito.find(item =>
        item.id_producto === id
    );

    if (!producto) {
        return;
    }

    const nuevaCantidad = producto.cantidad + cambio;

    // Validamos que la cantidad este dentro del stock
    if (nuevaCantidad < 1 || nuevaCantidad > producto.stock) {
        return;
    }

    producto.cantidad = nuevaCantidad;

    guardarCarrito(carrito);

    renderizarCarrito();
}

// Detectamos las acciones de cada producto
listaCarrito.addEventListener('click', event => {

    const boton = event.target.closest('button[data-accion]');

    if (!boton) {
        return;
    }

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.accion;

    // Ejecutamos la accion seleccionada
    switch (accion) {

        case 'aumentar':
            cambiarCantidad(id, 1);
            break;

        case 'disminuir':
            cambiarCantidad(id, -1);
            break;

        case 'eliminar':
            eliminarDelCarrito(id);
            renderizarCarrito();
            break;
    }
});

// Eliminamos todos los productos del carrito
botonVaciar.addEventListener('click', () => {

    if (confirm('¿Deseas vaciar el carrito?')) {

        vaciarCarrito();

        renderizarCarrito();
    }
});

// Mostramos el carrito al entrar a la pagina
renderizarCarrito();
// Detectamos cuando el cliente desea finalizar la compra
botonFinalizar.addEventListener('click', async () => {

    const carrito = obtenerCarrito();

    // Verificamos que haya productos
    if (carrito.length === 0) {
        return;
    }

    mensajeCarrito.textContent = '';
    mensajeCarrito.className = '';

    // Evitamos realizar varias compras al mismo tiempo
    botonFinalizar.disabled = true;

    try {

        // Consultamos si hay una sesion activa
        const sesion = await peticionAPI('auth.php');

        // Enviamos al login si no ha iniciado sesion
        if (!sesion.autenticado) {

            window.location.href = 'login.html?origen=carrito';

            return;
        }

        // Solo los clientes pueden realizar compras
        if (sesion.usuario.rol !== 'cliente') {

            throw new Error(
                'Debes iniciar sesión como cliente para realizar una compra'
            );
        }

        // Solicitamos la confirmacion de la compra
        if (!confirm('¿Deseas confirmar tu compra?')) {
            return;
        }

        // Preparamos los productos que enviaremos al backend
        const datos = {
            productos: carrito.map(producto => ({
                id_producto: producto.id_producto,
                cantidad: producto.cantidad
            }))
        };

        mensajeCarrito.textContent = 'Procesando compra...';

        // Registramos el pedido mediante la API
        const respuesta = await peticionAPI('pedidos.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        // Vaciamos el carrito si la compra fue exitosa
        vaciarCarrito();

        renderizarCarrito();

        // Mostramos la confirmacion del pedido
        mensajeCarrito.textContent =
            '¡Gracias por tu compra! Pedido #' + respuesta.id_pedido +
            ' registrado correctamente.';

        mensajeCarrito.className = 'mensajeExito';

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    } catch (error) {

        // Conservamos el carrito si ocurre un error
        mensajeCarrito.textContent = error.message;
        mensajeCarrito.className = 'mensajeError';

    } finally {

        botonFinalizar.disabled = obtenerCarrito().length === 0;
    }
});