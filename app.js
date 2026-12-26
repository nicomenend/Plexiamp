"use strict";

/* =========================================================
   1. CONFIGURACIÓN: pon tus datos aquí
   ========================================================= */
const CONFIG = {
  whatsapp: "593987894362",      // código de país + número, sin "+", espacios ni el 0 inicial
  instagram: "tu_usuario",       // solo el usuario, sin @ ni enlace
  tiktok: "tu_usuario",          // solo el usuario, sin @ ni enlace
  claveStorage: "carrito-tienda"
};

const NOMBRES_CATEGORIA = { parlantes: "Parlante", audifonos: "Audífonos" };

/* =========================================================
   2. ESTADO Y ELEMENTOS DE LA PÁGINA
   ========================================================= */
// El carrito guarda solo { idProducto: cantidad }.
// Nombre y precio se leen siempre del catálogo (PRODUCTOS).
let carrito = cargarCarrito();

const $ = (selector) => document.querySelector(selector);

const grid = $("#grid-productos");
const plantilla = $("#plantilla-producto");
const panel = $("#carrito");
const lista = $("#carrito-lista");

/* =========================================================
   3. UTILIDADES
   ========================================================= */
const formatoPrecio = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const buscarProducto = (id) => PRODUCTOS.find((p) => p.id === id);

// Se suma en centavos para evitar errores de decimales (0.1 + 0.2 != 0.3)
function calcularTotal() {
  const centavos = Object.entries(carrito).reduce(
    (suma, [id, cantidad]) => suma + Math.round(buscarProducto(id).precio * 100) * cantidad,
    0
  );
  return centavos / 100;
}

function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

/* =========================================================
   4. GUARDAR Y CARGAR (el carrito sobrevive al recargar)
   ========================================================= */
function cargarCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CONFIG.claveStorage)) || {};
    // Descarta productos que ya no existen y cantidades no válidas
    return Object.fromEntries(
      Object.entries(guardado).filter(
        ([id, n]) => PRODUCTOS.some((p) => p.id === id) && Number.isInteger(n) && n > 0
      )
    );
  } catch {
    return {};
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(CONFIG.claveStorage, JSON.stringify(carrito));
  } catch {
    // Si el navegador bloquea el almacenamiento, el carrito igual funciona
  }
}

/* =========================================================
   5. CATÁLOGO Y FILTROS
   ========================================================= */
function mostrarProductos(categoria = "todos") {
  const visibles = PRODUCTOS.filter((p) => categoria === "todos" || p.categoria === categoria);

  grid.replaceChildren(...visibles.map(crearTarjeta));
}

function crearTarjeta(producto) {
  const tarjeta = plantilla.content.firstElementChild.cloneNode(true);
  const imagen = tarjeta.querySelector("img");
  const marcador = tarjeta.querySelector(".tarjeta__sin-imagen");

  if (producto.imagen) {
    imagen.src = producto.imagen;
    imagen.alt = `Marshall ${producto.nombre}`;
    marcador.hidden = true;
    // Si la ruta está mal, vuelve a mostrar el recuadro
    imagen.addEventListener("error", () => {
      imagen.hidden = true;
      marcador.hidden = false;
    });
  } else {
    imagen.hidden = true;
  }

  tarjeta.querySelector(".tarjeta__categoria").textContent = NOMBRES_CATEGORIA[producto.categoria];
  tarjeta.querySelector(".tarjeta__nombre").textContent = producto.nombre;
  tarjeta.querySelector(".tarjeta__descripcion").textContent = producto.descripcion;
  tarjeta.querySelector(".tarjeta__precio").textContent = formatoPrecio.format(producto.precio);
  tarjeta.querySelector(".tarjeta__boton").dataset.id = producto.id;

  return tarjeta;
}

function activarFiltro(boton) {
  document.querySelectorAll(".filtro").forEach((b) => {
    b.classList.toggle("activo", b === boton);
    b.setAttribute("aria-pressed", String(b === boton));
  });
  mostrarProductos(boton.dataset.categoria);
}

/* =========================================================
   6. CARRITO
   ========================================================= */
// cambio = +1 suma, -1 resta. Si llega a 0, el producto se elimina.
function cambiarCantidad(id, cambio) {
  const nueva = (carrito[id] || 0) + cambio;

  if (nueva > 0) carrito[id] = nueva;
  else delete carrito[id];

  actualizarCarrito();
}

function eliminarProducto(id) {
  delete carrito[id];
  actualizarCarrito();
}

// Redibuja el carrito completo. Se llama después de cada cambio.
function actualizarCarrito() {
  // Recuerda qué botón tenía el foco para no perderlo al redibujar
  const foco = lista.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
  const entradas = Object.entries(carrito);

  lista.replaceChildren(...entradas.map(([id, cantidad]) => crearItem(buscarProducto(id), cantidad)));

  $("#carrito-vacio").hidden = entradas.length > 0;
  $("#carrito-total").textContent = formatoPrecio.format(calcularTotal());
  $("#contador-carrito").textContent = entradas.reduce((suma, [, n]) => suma + n, 0);
  actualizarBotonComprar();

  if (foco) {
    const boton = lista.querySelector(`[data-id="${foco.id}"][data-accion="${foco.accion}"]`);
    (boton || $("#cerrar-carrito")).focus();
  }

  guardarCarrito();
}

function crearItem(producto, cantidad) {
  const item = crear("li", "item");

  const filaSuperior = crear("div", "item__fila");
  filaSuperior.append(
    crear("strong", "", producto.nombre),
    crear("span", "", formatoPrecio.format(Math.round(producto.precio * 100) * cantidad / 100))
  );

  const controles = crear("div", "item__cantidad");
  controles.append(
    crearBotonItem("−", "restar", producto, "Quitar una unidad de"),
    crear("span", "", cantidad),
    crearBotonItem("+", "sumar", producto, "Agregar una unidad de")
  );

  const filaInferior = crear("div", "item__fila");
  filaInferior.append(controles, crearBotonItem("Eliminar", "eliminar", producto, "Eliminar", "item__eliminar"));

  item.append(filaSuperior, filaInferior);
  return item;
}

function crearBotonItem(texto, accion, producto, etiqueta, clase) {
  const boton = crear("button", clase, texto);
  boton.type = "button";
  boton.dataset.accion = accion;
  boton.dataset.id = producto.id;
  boton.setAttribute("aria-label", `${etiqueta} ${producto.nombre}`);
  return boton;
}

/* =========================================================
   7. BOTÓN COMPRAR (abre WhatsApp con los productos)
   ========================================================= */
function armarMensaje() {
  const lineas = Object.entries(carrito).map(([id, cantidad]) => {
    const p = buscarProducto(id);
    const subtotal = Math.round(p.precio * 100) * cantidad / 100;
    return `- ${cantidad} x Marshall ${p.nombre}: ${formatoPrecio.format(subtotal)}`;
  });

  return [
    "Hola, estoy interesado en estos productos:",
    "",
    ...lineas,
    "",
    `Total: ${formatoPrecio.format(calcularTotal())}`
  ].join("\n");
}

// El botón es un enlace normal: su href se actualiza con cada cambio del carrito.
// Así funciona en iPhone/iPad sin que el navegador bloquee la ventana.
function actualizarBotonComprar() {
  const boton = $("#btn-comprar");
  const hayProductos = Object.keys(carrito).length > 0;

  boton.setAttribute("aria-disabled", String(!hayProductos));
  boton.tabIndex = hayProductos ? 0 : -1;

  if (hayProductos) {
    boton.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(armarMensaje())}`;
  } else {
    boton.removeAttribute("href");
  }
}

/* =========================================================
   8. AVISO
   ========================================================= */
let temporizadorAviso;

function mostrarAviso(texto) {
  const aviso = $("#aviso");
  aviso.textContent = texto;
  aviso.classList.add("visible");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove("visible"), 2000);
}

/* =========================================================
   9. MÚSICA DE LA PORTADA
   ========================================================= */
const audio = $("#pista-audio");
const btnPlay = $("#btn-play");
const sliderVolumen = $("#slider-volumen");

// Volumen inicial = valor de la barra (50%)
audio.volume = Number(sliderVolumen.value);

// La barra se "llena" de dorado según el volumen (el CSS lee la variable --v, de 0 a 1)
const pintarBarra = () => sliderVolumen.style.setProperty("--v", sliderVolumen.value);
pintarBarra();

// iPhone y iPad ignoran audio.volume (siempre suena al 100%).
// Si detectamos eso, el volumen se controla con la Web Audio API.
const volumenAjustable = audio.volume === Number(sliderVolumen.value);
let contextoAudio = null;
let ganancia = null;

function activarVolumenAlternativo() {
  if (volumenAjustable || contextoAudio) return;

  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return;

  contextoAudio = new Contexto();
  ganancia = contextoAudio.createGain();
  ganancia.gain.value = Number(sliderVolumen.value);
  contextoAudio.createMediaElementSource(audio).connect(ganancia).connect(contextoAudio.destination);
}

btnPlay.addEventListener("click", () => {
  if (!audio.paused) {
    audio.pause();
    return;
  }

  activarVolumenAlternativo();
  const reproduccion = audio.play();
  if (contextoAudio) contextoAudio.resume();

  // Si el archivo no existe o el navegador no lo puede reproducir
  if (reproduccion) reproduccion.catch(() => mostrarAviso("No se pudo reproducir la música"));
});

// El botón sigue al estado real del audio (también si se pausa desde fuera)
audio.addEventListener("play", () => {
  btnPlay.textContent = "❚❚";
  btnPlay.setAttribute("aria-label", "Pausar música");
});
audio.addEventListener("pause", () => {
  btnPlay.textContent = "▶";
  btnPlay.setAttribute("aria-label", "Reproducir música");
});

// Cambia el volumen en tiempo real al mover la barra
sliderVolumen.addEventListener("input", (e) => {
  const volumen = Number(e.target.value);
  pintarBarra();
  if (ganancia) ganancia.gain.value = volumen;
  else audio.volume = volumen;
});

/* =========================================================
   10. EVENTOS E INICIO
   ========================================================= */
$("#filtros").addEventListener("click", (e) => {
  const boton = e.target.closest(".filtro");
  if (boton) activarFiltro(boton);
});

// Un solo "listener" para todos los botones Comprar (delegación de eventos)
grid.addEventListener("click", (e) => {
  const boton = e.target.closest(".tarjeta__boton");
  if (!boton) return;

  cambiarCantidad(boton.dataset.id, 1);
  mostrarAviso(`${buscarProducto(boton.dataset.id).nombre} agregado al carrito`);
});

lista.addEventListener("click", (e) => {
  const boton = e.target.closest("button");
  if (!boton) return;

  const { accion, id } = boton.dataset;
  if (accion === "sumar") cambiarCantidad(id, 1);
  if (accion === "restar") cambiarCantidad(id, -1);
  if (accion === "eliminar") eliminarProducto(id);
});

$("#abrir-carrito").addEventListener("click", () => panel.showModal());
$("#cerrar-carrito").addEventListener("click", () => panel.close());
// Clic en el fondo oscuro = cerrar
panel.addEventListener("click", (e) => { if (e.target === panel) panel.close(); });

// Botón flotante de WhatsApp: abre el chat con un saludo
const btnWhatsapp = $("#btn-whatsapp-flotante");
if (btnWhatsapp) {
  const saludo = encodeURIComponent("Hola, vengo de PLEXI AMP y tengo una consulta.");
  btnWhatsapp.href = `https://wa.me/${CONFIG.whatsapp}?text=${saludo}`;
}

// Botones flotantes de redes sociales
$("#btn-instagram").href = `https://www.instagram.com/${CONFIG.instagram}`;
$("#btn-tiktok").href = `https://www.tiktok.com/@${CONFIG.tiktok}`;

mostrarProductos();
actualizarCarrito();
