// Consultamos si el usuario tiene una sesion activa
async function cargarSesion() {
  // Obtenemos el enlace de la cuenta que se encuentra en el menu
  const enlaceCuenta = document.getElementById("enlaceCuenta");

  try {
    // Consultamos la API para conocer el estado de la sesion
    // Esperamos la respuesta del backend antes de continuar
    const sesion = await peticionAPI("auth.php");

    // Si el usuario no ha iniciado sesion, utilizamos el carrito de visitante
    if (!sesion.autenticado) {
      cerrarCarritoUsuario();

      // Detenemos la funcion porque no hay un usuario autenticado
      return;
    }

    // Obtenemos la informacion del usuario que tiene la sesion activa
    const usuario = sesion.usuario;

    // Verificamos si el usuario tiene el rol de cliente
    if (usuario.rol === "cliente") {
      // Guardamos el id del cliente en el localStorage
      // Esto nos permite identificar el carrito que le corresponde
      localStorage.setItem(CLAVE_USUARIO, usuario.id_usuario);

      // Actualizamos el contador con las unidades de su carrito
      actualizarContadorCarrito();
    } else {
      // Si no es un cliente, dejamos de utilizar el carrito asociado al usuario
      cerrarCarritoUsuario();
    }

    // Verificamos que el enlace de la cuenta exista en el HTML
    // Esto evita errores en las paginas que no tienen este elemento
    if (!enlaceCuenta) {
      return;
    }

    // Personalizamos el enlace de la cuenta con el nombre del usuario
    enlaceCuenta.textContent = "Hola, " + usuario.nombre;

    // Mostramos diferentes opciones en el menu segun el rol del usuario
    if (usuario.rol === "cliente") {
      // Cambiamos la direccion del enlace para acceder al historial de compras
      enlaceCuenta.href = "misPedidos.html";

      // Creamos un nuevo enlace utilizando createElement
      const enlacePedidos = document.createElement("a");

      // Establecemos la direccion y el texto del enlace
      enlacePedidos.href = "misPedidos.html";
      enlacePedidos.textContent = "Mis pedidos";

      // Utilizamos after para agregar el enlace despues del enlace de la cuenta
      enlaceCuenta.after(enlacePedidos);
    } else {
      // Si es administrador, mostramos el acceso al panel administrativo
      enlaceCuenta.href = "admin.html";
      enlaceCuenta.textContent = "Panel administrativo";
    }

    // Creamos dinamicamente el boton para cerrar sesion
    const botonCerrar = document.createElement("button");

    // Indicamos que es un boton normal y no de envio de formulario
    botonCerrar.type = "button";

    // Asignamos la clase de CSS y el texto que se muestra en el boton
    botonCerrar.className = "botonCerrarSesion";
    botonCerrar.textContent = "Cerrar sesión";

    // Utilizamos parentElement para obtener el contenedor del enlace de la cuenta
    // Con appendChild agregamos el boton dentro de ese mismo contenedor
    enlaceCuenta.parentElement.appendChild(botonCerrar);

    // Asociamos el evento click con la funcion encargada de cerrar sesion
    botonCerrar.addEventListener("click", cerrarSesion);
  } catch (error) {
    // Capturamos los errores que se puedan presentar al consultar la sesion
    // Mostramos el mensaje en la consola para identificar el problema
    console.error(error.message);
  }
}

// Cerramos la sesion del usuario
async function cerrarSesion() {
  try {
    // Enviamos una peticion a la API para finalizar la sesion
    // Utilizamos DELETE porque queremos eliminar la sesion activa
    // Esperamos la respuesta del servidor antes de continuar
    await peticionAPI("auth.php", {
      method: "DELETE",
    });

    // Eliminamos la referencia al cliente en el localStorage
    // Conservamos sus productos guardados para cuando vuelva a iniciar sesion
    // A partir de este momento utilizamos el carrito de visitante
    cerrarCarritoUsuario();

    // Redirigimos al usuario a la pagina principal
    window.location.href = "index.html";
  } catch (error) {
    // Mostramos una alerta si ocurre algun error al cerrar sesion
    alert(error.message);
  }
}

// Ejecutamos la funcion cuando se carga el archivo
// Asi verificamos la sesion y actualizamos las opciones del menu
cargarSesion();
