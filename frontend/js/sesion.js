// Consultamos si el usuario tiene una sesion activa
async function cargarSesion() {
  const enlaceCuenta = document.getElementById("enlaceCuenta");

  try {
    const sesion = await peticionAPI("auth.php");

    // Si no hay sesion usamos el carrito de visitante
    if (!sesion.autenticado) {
      cerrarCarritoUsuario();
      return;
    }

    const usuario = sesion.usuario;

    // Identificamos el carrito del usuario
    if (usuario.rol === "cliente") {
      localStorage.setItem(CLAVE_USUARIO, usuario.id_usuario);

      actualizarContadorCarrito();
    } else {
      cerrarCarritoUsuario();
    }

    if (!enlaceCuenta) {
      return;
    }

    enlaceCuenta.textContent = "Hola, " + usuario.nombre;

    // Mostramos las opciones segun el rol
    if (usuario.rol === "cliente") {
      enlaceCuenta.href = "misPedidos.html";

      const enlacePedidos = document.createElement("a");

      enlacePedidos.href = "misPedidos.html";
      enlacePedidos.textContent = "Mis pedidos";

      enlaceCuenta.after(enlacePedidos);
    } else {
      enlaceCuenta.href = "admin.html";
      enlaceCuenta.textContent = "Panel administrativo";
    }

    // Creamos el boton para cerrar sesion
    const botonCerrar = document.createElement("button");

    botonCerrar.type = "button";
    botonCerrar.className = "botonCerrarSesion";
    botonCerrar.textContent = "Cerrar sesión";

    enlaceCuenta.parentElement.appendChild(botonCerrar);

    botonCerrar.addEventListener("click", cerrarSesion);
  } catch (error) {
    console.error(error.message);
  }
}

// Cerramos la sesion del usuario
async function cerrarSesion() {
  try {
    await peticionAPI("auth.php", {
      method: "DELETE",
    });

    cerrarCarritoUsuario();

    window.location.href = "index.html";
  } catch (error) {
    alert(error.message);
  }
}

cargarSesion();
