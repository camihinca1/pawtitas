// Ruta de las API del backend, subimos dos niveles de carpetas
const API_URL = "../../backend/api/";

// Realiza las peticiones al servidor
async function peticionAPI(ruta, opciones = {}) {
  // Fetch realiza la peticion HTTP y await espera la respuesta
  const respuesta = await fetch(API_URL + ruta, opciones);

  // Convertimos la respuesta JSON a datos de JavaScript
  const datos = await respuesta.json();

  // Verificamos si la respuesta HTTP fue exitosa
  if (!respuesta.ok) {
    // Lanzamos el error recibido del backend o un mensaje predeterminado
    throw new Error(datos.error || "Error en la petición");
  }

  return datos;
}

// Formato de precios en pesos colombianos
function formatearPrecio(precio) {
  // Intl.NumberFormat permite dar formato a los numeros segun la region
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",

    // Mostramos los precios sin decimales
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(precio);
}

// Obtiene la ruta de la imagen
function obtenerImagen(imagen) {
  // Si no hay imagen o esta vacia usamos la predeterminada
  if (!imagen || !imagen.trim()) {
    return "../img/productos/predeterminada.png";
  }

  // La expresion regular verifica si la imagen comienza por HTTP o HTTPS
  // test devuelve true si encuentra una coincidencia
  if (/^https?:\/\//i.test(imagen)) {
    return imagen;
  }

  // Construimos la ruta local codificando los caracteres especiales
  return "../img/productos/" + encodeURIComponent(imagen);
}

// Cambia las imagenes que no cargan
function verificarImagen(imagen) {
  const predeterminada = "../img/productos/predeterminada.png";

  // Funcion interna que reemplaza la imagen por la predeterminada
  function reemplazarImagen() {
    // Quitamos el listener para evitar un ciclo si la otra imagen tampoco carga
    imagen.removeEventListener("error", reemplazarImagen);
    imagen.src = predeterminada;
  }

  // Escuchamos el evento error y ejecutamos la funcion cuando ocurre
  imagen.addEventListener("error", reemplazarImagen);

  // Verificamos si la imagen ya termino de cargar pero no tiene ancho
  if (imagen.complete && imagen.naturalWidth === 0) {
    reemplazarImagen();
  }
}

// Evita interpretar los datos como codigo HTML
function escaparHTML(valor) {
  // Creamos un div temporal sin agregarlo a la pagina
  const elemento = document.createElement("div");

  // textContent trata los datos como texto y no como HTML
  // Si el valor es null o undefined usamos una cadena vacia
  elemento.textContent = valor ?? "";

  // Obtenemos el contenido escapado y reemplazamos las comillas
  // La g indica que se reemplazan todas las coincidencias
  return elemento.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
