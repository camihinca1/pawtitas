// Obtenemos los elementos del HTML mediante su ID
const listaCarrito = document.getElementById('listaCarrito');
const mensajeCarrito = document.getElementById('mensajeCarrito');
const botonVaciar = document.getElementById('vaciarCarrito');
const botonFinalizar = document.getElementById('finalizarCompra');

// Mostramos los productos guardados en el carrito
function renderizarCarrito() {

    // Recuperamos los productos almacenados en localStorage
    const carrito = obtenerCarrito();

    // Limpiamos el contenido anterior para evitar duplicados
    listaCarrito.innerHTML = '';

    // Length nos indica la cantidad de elementos del arreglo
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

    // Recorremos el arreglo con forEach y creamos una tarjeta por cada producto
    carrito.forEach(producto => {

        const tarjeta = document.createElement('article');

        tarjeta.className = 'productoCarrito';

        // Calculamos el subtotal y convertimos el ID a numero
        const subtotal = producto.precio * producto.cantidad;
        const id = Number(producto.id_producto);

        // Generamos el HTML dinamicamente usando comillas invertidas y ${}
        // Los atributos data-id y data-accion permiten identificar cada boton
        // Usamos ternarios para deshabilitar los botones segun la cantidad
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

        // querySelector busca la imagen dentro de la tarjeta
        verificarImagen(tarjeta.querySelector('img'));

        // Agregamos la tarjeta al contenedor del carrito
        listaCarrito.appendChild(tarjeta);
    });

    actualizarResumen(carrito);

    // Ocultamos el boton vaciar y deshabilitamos la compra si no hay productos
    botonVaciar.hidden = carrito.length === 0;
    botonFinalizar.disabled = carrito.length === 0;
}

// Calculamos las unidades y el precio total
function actualizarResumen(carrito) {

    // reduce acumula las cantidades de todos los productos
    // El 0 es el valor inicial del acumulador
    const unidades = carrito.reduce(
        (suma, producto) => suma + producto.cantidad, 0
    );

    // Multiplicamos el precio por la cantidad y acumulamos los subtotales
    const total = carrito.reduce(
        (suma, producto) =>
            suma + producto.precio * producto.cantidad, 0
    );

    // Actualizamos el texto visible del resumen
    document.getElementById('totalUnidades').textContent = unidades;

    document.getElementById('subtotalCarrito').textContent =
        formatearPrecio(total);

    document.getElementById('totalCarrito').textContent =
        formatearPrecio(total);
}

// Modificamos la cantidad de un producto
function cambiarCantidad(id, cambio) {

    const carrito = obtenerCarrito();

    // find busca el primer producto que coincide con el ID
    const producto = carrito.find(item =>
        item.id_producto === id
    );

    // Si no encontramos el producto terminamos la funcion
    if (!producto) {
        return;
    }

    // El cambio puede ser 1 para aumentar o -1 para disminuir
    const nuevaCantidad = producto.cantidad + cambio;

    // Validamos que la cantidad no sea menor a 1 ni supere el stock
    if (nuevaCantidad < 1 || nuevaCantidad > producto.stock) {
        return;
    }

    producto.cantidad = nuevaCantidad;

    // Guardamos el carrito actualizado en localStorage
    guardarCarrito(carrito);

    // Volvemos a mostrar los productos con las nuevas cantidades
    renderizarCarrito();
}

// Detectamos las acciones de cada producto desde el contenedor
listaCarrito.addEventListener('click', event => {

    // event.target indica donde se hizo clic
    // closest busca el boton mas cercano que tenga el atributo data-accion
    const boton = event.target.closest('button[data-accion]');

    if (!boton) {
        return;
    }

    // dataset permite obtener los atributos data-id y data-accion del HTML
    const id = Number(boton.dataset.id);
    const accion = boton.dataset.accion;

    // Switch ejecuta el caso correspondiente a la accion seleccionada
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

// Escuchamos el clic del boton para eliminar todos los productos
botonVaciar.addEventListener('click', () => {

    // confirm devuelve true si el usuario acepta y false si cancela
    if (confirm('¿Deseas vaciar el carrito?')) {

        vaciarCarrito();

        renderizarCarrito();
    }
});

// Mostramos el carrito al entrar a la pagina
renderizarCarrito();

// Detectamos cuando el cliente desea finalizar la compra
// Usamos async porque vamos a realizar peticiones al backend
botonFinalizar.addEventListener('click', async () => {

    const carrito = obtenerCarrito();

    // Verificamos que haya productos antes de continuar
    if (carrito.length === 0) {
        return;
    }

    // Limpiamos los mensajes y estilos anteriores
    mensajeCarrito.textContent = '';
    mensajeCarrito.className = '';

    // Deshabilitamos el boton para evitar compras repetidas
    botonFinalizar.disabled = true;

    try {

        // Consultamos si hay una sesion activa y esperamos la respuesta
        const sesion = await peticionAPI('auth.php');

        // Enviamos al login si no ha iniciado sesion
        if (!sesion.autenticado) {

            // El parametro origen permite regresar al carrito despues del login
            window.location.href = 'login.html?origen=carrito';

            return;
        }

        // Solo los clientes pueden realizar compras
        if (sesion.usuario.rol !== 'cliente') {

            // Lanzamos una excepcion que sera manejada en el catch
            throw new Error(
                'Debes iniciar sesión como cliente para realizar una compra'
            );
        }

        // Solicitamos la confirmacion de la compra
        if (!confirm('¿Deseas confirmar tu compra?')) {
            return;
        }

        // map crea un nuevo arreglo con el ID y la cantidad de cada producto
        // No enviamos los precios porque el backend los consulta en la base de datos
        const datos = {
            productos: carrito.map(producto => ({
                id_producto: producto.id_producto,
                cantidad: producto.cantidad
            }))
        };

        mensajeCarrito.textContent = 'Procesando compra...';

        // Usamos POST porque vamos a registrar un nuevo pedido
        const respuesta = await peticionAPI('pedidos.php', {
            method: 'POST',

            // Indicamos que los datos enviados estan en formato JSON
            headers: {
                'Content-Type': 'application/json'
            },

            // stringify convierte el objeto de JavaScript a JSON
            body: JSON.stringify(datos)
        });

        // Vaciamos el carrito solo si la peticion fue exitosa
        vaciarCarrito();

        renderizarCarrito();

        // Mostramos la confirmacion con el ID del pedido recibido del backend
        mensajeCarrito.textContent =
            '¡Gracias por tu compra! Pedido #' + respuesta.id_pedido +
            ' registrado correctamente.';

        mensajeCarrito.className = 'mensajeExito';

        // Desplazamos la pagina hacia arriba de forma suave
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    } catch (error) {

        // Mostramos el mensaje de error sin vaciar el carrito
        mensajeCarrito.textContent = error.message;
        mensajeCarrito.className = 'mensajeError';

    } finally {

        // finally se ejecuta independientemente de si ocurre un error
        // Habilitamos nuevamente el boton si todavia hay productos
        botonFinalizar.disabled = obtenerCarrito().length === 0;
    }
});
