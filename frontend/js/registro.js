// Obtenemos los elementos del HTML que necesitamos para el registro
const formularioRegistro = document.getElementById("formularioRegistro");
const mensajeRegistro = document.getElementById("mensajeRegistro");
const botonRegistro = document.getElementById("botonRegistro");

// Obtenemos los campos de contraseña y la casilla para mostrarlas
const clave = document.getElementById("clave");
const confirmarClave = document.getElementById("confirmarClave");
const mostrarClave = document.getElementById("mostrarClave");

// Detectamos cuando el usuario marca o desmarca la casilla de mostrar clave
mostrarClave.addEventListener("change", () => {
  // Si la casilla esta marcada, mostramos las contraseñas como texto
  // De lo contrario, las mantenemos ocultas
  const tipo = mostrarClave.checked ? "text" : "password";

  // Cambiamos el tipo de ambos campos al mismo tiempo
  clave.type = tipo;
  confirmarClave.type = tipo;
});

// Detectamos cuando el usuario envia el formulario de registro
formularioRegistro.addEventListener("submit", async (event) => {
  // Evitamos que la pagina se recargue al enviar el formulario
  event.preventDefault();

  // Comparamos las contraseñas ingresadas por el usuario
  // Si son diferentes, mostramos un mensaje de error
  if (clave.value !== confirmarClave.value) {
    mensajeRegistro.textContent = "Las contraseñas no coinciden";

    // Aplicamos la clase de CSS correspondiente a los mensajes de error
    mensajeRegistro.className = "mensajeError";

    // Detenemos la funcion para no enviar los datos al servidor
    return;
  }

  // Creamos un objeto con los datos ingresados por el cliente
  // Utilizamos value para obtener el contenido de cada campo
  // Utilizamos trim para eliminar los espacios al inicio y al final
  const datos = {
    nombre: document.getElementById("nombre").value.trim(),
    apellido: document.getElementById("apellido").value.trim(),
    correo: document.getElementById("correo").value.trim(),
    telefono: document.getElementById("telefono").value.trim(),
    ciudad: document.getElementById("ciudad").value.trim(),
    via: document.getElementById("via").value.trim(),
    numero: document.getElementById("numero").value.trim(),

    // Conservamos la contraseña tal como la ingreso el usuario
    clave: clave.value,
  };

  // Utilizamos Object.values para obtener los valores del objeto datos
  // Con some verificamos si al menos uno de los campos esta vacio
  // Tambien verificamos que no contenga solamente espacios
  if (Object.values(datos).some((valor) => !valor.trim())) {
    mensajeRegistro.textContent = "Todos los campos son obligatorios";
    mensajeRegistro.className = "mensajeError";

    // No continuamos con el registro si falta algun dato
    return;
  }

  // Mostramos un mensaje mientras se realiza el registro
  mensajeRegistro.textContent = "Creando cuenta...";

  // Eliminamos las clases de mensajes anteriores
  mensajeRegistro.className = "";

  // Deshabilitamos el boton para evitar que el usuario envie varias peticiones
  botonRegistro.disabled = true;

  try {
    // Enviamos los datos del cliente a la API de registro
    // Utilizamos await para esperar la respuesta del backend
    const respuesta = await peticionAPI("registro.php", {
      // Utilizamos POST porque estamos enviando datos para crear un usuario
      method: "POST",

      // Indicamos que los datos se envian en formato JSON
      headers: {
        "Content-Type": "application/json",
      },

      // Convertimos el objeto de datos a una cadena en formato JSON
      body: JSON.stringify(datos),
    });

    // Mostramos el mensaje de registro exitoso recibido desde el backend
    mensajeRegistro.textContent = respuesta.mensaje;

    // Aplicamos la clase de CSS correspondiente a los mensajes exitosos
    mensajeRegistro.className = "mensajeExito";

    // Restablecemos los campos del formulario a sus valores iniciales
    formularioRegistro.reset();

    // Volvemos a ocultar las contraseñas despues de limpiar el formulario
    clave.type = "password";
    confirmarClave.type = "password";

    // Utilizamos setTimeout para esperar antes de cambiar de pagina
    // Esperamos 1500 milisegundos para que el cliente pueda leer el mensaje
    // Despues lo enviamos a la pagina de inicio de sesion
    setTimeout(() => {
      window.location.href = "login.html";
    }, 1500);
  } catch (error) {
    // Capturamos los errores que se puedan presentar durante el registro
    // Por ejemplo, si el correo ya se encuentra registrado o falla la conexion
    mensajeRegistro.textContent = error.message;

    // Aplicamos la clase de CSS para mostrar el mensaje de error
    mensajeRegistro.className = "mensajeError";

    // Habilitamos nuevamente el boton para que el usuario pueda intentarlo
    botonRegistro.disabled = false;
  }
});
