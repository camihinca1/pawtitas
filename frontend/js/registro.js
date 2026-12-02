// Obtenemos los elementos del formulario
const formularioRegistro = document.getElementById("formularioRegistro");
const mensajeRegistro = document.getElementById("mensajeRegistro");
const botonRegistro = document.getElementById("botonRegistro");

const clave = document.getElementById("clave");
const confirmarClave = document.getElementById("confirmarClave");
const mostrarClave = document.getElementById("mostrarClave");

// Mostramos u ocultamos las contraseñas
mostrarClave.addEventListener("change", () => {
  const tipo = mostrarClave.checked ? "text" : "password";

  clave.type = tipo;
  confirmarClave.type = tipo;
});

// Detectamos el envio del formulario
formularioRegistro.addEventListener("submit", async (event) => {
  event.preventDefault();

  // Verificamos que las contraseñas coincidan
  if (clave.value !== confirmarClave.value) {
    mensajeRegistro.textContent = "Las contraseñas no coinciden";
    mensajeRegistro.className = "mensajeError";

    return;
  }

  // Obtenemos los datos ingresados por el cliente
  const datos = {
    nombre: document.getElementById("nombre").value.trim(),
    apellido: document.getElementById("apellido").value.trim(),
    correo: document.getElementById("correo").value.trim(),
    telefono: document.getElementById("telefono").value.trim(),
    ciudad: document.getElementById("ciudad").value.trim(),
    via: document.getElementById("via").value.trim(),
    numero: document.getElementById("numero").value.trim(),
    clave: clave.value,
  };

  // Verificamos que no haya campos vacios
  if (Object.values(datos).some((valor) => !valor.trim())) {
    mensajeRegistro.textContent = "Todos los campos son obligatorios";
    mensajeRegistro.className = "mensajeError";

    return;
  }

  mensajeRegistro.textContent = "Creando cuenta...";
  mensajeRegistro.className = "";

  // Evitamos enviar varias peticiones
  botonRegistro.disabled = true;

  try {
    // Enviamos los datos a la API de registro
    const respuesta = await peticionAPI("registro.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(datos),
    });

    // Mostramos el mensaje de registro exitoso
    mensajeRegistro.textContent = respuesta.mensaje;
    mensajeRegistro.className = "mensajeExito";

    formularioRegistro.reset();

    clave.type = "password";
    confirmarClave.type = "password";

    // Enviamos al cliente al inicio de sesion
    setTimeout(() => {
      window.location.href = "login.html";
    }, 1500);
  } catch (error) {
    // Mostramos el error recibido desde la API
    mensajeRegistro.textContent = error.message;
    mensajeRegistro.className = "mensajeError";

    botonRegistro.disabled = false;
  }
});
