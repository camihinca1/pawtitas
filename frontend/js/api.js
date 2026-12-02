// Ruta de las API del backend
const API_URL = "../../backend/api/";

// Realiza las peticiones al servidor
async function peticionAPI(ruta, opciones = {}) {
  const respuesta = await fetch(API_URL + ruta, opciones);
  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.error || "Error en la petición");
  }

  return datos;
}

// Formato de precios en pesos colombianos
function formatearPrecio(precio) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(precio);
}

// Obtiene la ruta de la imagen
function obtenerImagen(imagen) {
  if (!imagen || !imagen.trim()) {
    return "../img/productos/predeterminada.png";
  }

  if (/^https?:\/\//i.test(imagen)) {
    return imagen;
  }

  return "../img/productos/" + encodeURIComponent(imagen);
}
// Cambia las imagenes que no cargan
function verificarImagen(imagen) {
  const predeterminada = "../img/productos/predeterminada.png";

  function reemplazarImagen() {
    imagen.removeEventListener("error", reemplazarImagen);
    imagen.src = predeterminada;
  }

  imagen.addEventListener("error", reemplazarImagen);

  if (imagen.complete && imagen.naturalWidth === 0) {
    reemplazarImagen();
  }
}
// Evita interpretar los datos como codigo HTML
function escaparHTML(valor) {
  const elemento = document.createElement("div");
  elemento.textContent = valor ?? "";

  return elemento.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
