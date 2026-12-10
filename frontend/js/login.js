// Obtenemos los elementos del HTML que necesitamos para el inicio de sesion
const formularioLogin = document.getElementById("formularioLogin");
const mensajeLogin = document.getElementById("mensajeLogin");
const botonLogin = document.getElementById("botonLogin");
const clave = document.getElementById("clave");
const mostrarClave = document.getElementById("mostrarClave");

// Detectamos cuando el usuario marca o desmarca la casilla de mostrar clave
mostrarClave.addEventListener("change", () => {
  // Si la casilla esta marcada, mostramos la contraseña como texto
  // De lo contrario, la mantenemos oculta
  clave.type = mostrarClave.checked ? "text" : "password";
});

// Detectamos cuando el usuario envia el formulario
formularioLogin.addEventListener("submit", async (event) => {
  // Evitamos que la pagina se recargue al enviar el formulario
  event.preventDefault();

  // Creamos un objeto con los datos ingresados por el usuario
  const datos = {
    // Utilizamos trim para eliminar los espacios al inicio y al final del correo
    correo: document.getElementById("correo").value.trim(),
    clave: clave.value,
  };

  // Mostramos un mensaje mientras se realiza la peticion
  mensajeLogin.textContent = "Iniciando sesión...";

  // Eliminamos las clases de mensajes anteriores
  mensajeLogin.className = "";

  // Deshabilitamos el boton para evitar que se envie el formulario varias veces
  botonLogin.disabled = true;

  try {
    // Enviamos las credenciales a la API para validar el usuario
    // Utilizamos await para esperar la respuesta del backend
    const respuesta = await peticionAPI("auth.php", {
      // Utilizamos POST porque estamos enviando datos al servidor
      method: "POST",

      // Indicamos que los datos se envian en formato JSON
      headers: {
        "Content-Type": "application/json",
      },

      // Convertimos el objeto de datos a formato JSON
      body: JSON.stringify(datos),
    });

    // Asociamos el carrito al usuario que acaba de iniciar sesion
    // Si es un cliente, recuperamos los productos de su carrito
    iniciarCarritoUsuario(respuesta.usuario);

    // Mostramos el mensaje que recibimos del backend
    mensajeLogin.textContent = respuesta.mensaje;

    // Aplicamos la clase de CSS correspondiente a un mensaje exitoso
    mensajeLogin.className = "mensajeExito";

    // Verificamos el rol del usuario para saber a que pagina enviarlo
    if (respuesta.usuario.rol === "administrador") {
      // Si es administrador, lo enviamos al panel administrativo
      window.location.href = "admin.html";
    } else {
      // Obtenemos los parametros que vienen en la URL
      // Esto nos permite saber desde que parte de la pagina llego el cliente
      const parametros = new URLSearchParams(window.location.search);

      // Verificamos si el cliente inicio sesion desde el carrito
      if (parametros.get("origen") === "carrito") {
        // Lo regresamos al carrito para que pueda continuar con su compra
        window.location.href = "carrito.html";
      } else {
        // Si no venia desde el carrito, lo enviamos a la pagina principal
        window.location.href = "index.html";
      }
    }
  } catch (error) {
    // Capturamos los errores que se puedan presentar durante el inicio de sesion
    // Por ejemplo, credenciales incorrectas o problemas de conexion
    mensajeLogin.textContent = error.message;

    // Aplicamos la clase de CSS para mostrar el mensaje de error
    mensajeLogin.className = "mensajeError";
  } finally {
    // Volvemos a habilitar el boton independientemente del resultado
    // Esto permite que el usuario pueda intentar iniciar sesion nuevamente
    botonLogin.disabled = false;
  }
});
