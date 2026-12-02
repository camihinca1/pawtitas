// Obtenemos los elementos del formulario
const formularioLogin = document.getElementById("formularioLogin");
const mensajeLogin = document.getElementById("mensajeLogin");
const botonLogin = document.getElementById("botonLogin");
const clave = document.getElementById("clave");
const mostrarClave = document.getElementById("mostrarClave");

// Mostramos u ocultamos la contraseña
mostrarClave.addEventListener("change", () => {
  clave.type = mostrarClave.checked ? "text" : "password";
});

// Detectamos el envio del formulario
formularioLogin.addEventListener("submit", async (event) => {
  event.preventDefault();

  const datos = {
    correo: document.getElementById("correo").value.trim(),
    clave: clave.value,
  };

  mensajeLogin.textContent = "Iniciando sesión...";
  mensajeLogin.className = "";

  botonLogin.disabled = true;

  try {
    // Enviamos las credenciales a la API
    const respuesta = await peticionAPI("auth.php", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(datos),
    });

    // Asociamos el carrito al usuario autenticado
    iniciarCarritoUsuario(respuesta.usuario);

    mensajeLogin.textContent = respuesta.mensaje;
    mensajeLogin.className = "mensajeExito";

    // Redirigimos al usuario segun su rol
    if (respuesta.usuario.rol === "administrador") {
      window.location.href = "admin.html";
    } else {
      const parametros = new URLSearchParams(window.location.search);

      if (parametros.get("origen") === "carrito") {
        window.location.href = "carrito.html";
      } else {
        window.location.href = "index.html";
      }
    }
  } catch (error) {
    mensajeLogin.textContent = error.message;
    mensajeLogin.className = "mensajeError";
  } finally {
    botonLogin.disabled = false;
  }
});
