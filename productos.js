/* =========================================================
   CATÁLOGO: para agregar un producto copia un bloque { ... }

   id        -> único, sin espacios (el carrito lo usa para identificarlo)
   categoria -> "parlantes" o "audifonos" (sin tilde)
   precio    -> en dólares, con punto decimal
   imagen    -> ruta, p. ej. "img/emberton-3.jpg". Vacío = recuadro gris

   Los precios son de REFERENCIA: reemplázalos por tus precios de venta.
   ========================================================= */
const PRODUCTOS = [
  {
    id: "action-12",
    nombre: "Acton III",
    categoria: "parlantes",
    descripcion: "El Marshall Acton III es la pieza perfecta para quienes buscan audio de alta fidelidad con carácter en salas, estudios u oficinas.",
    precio: 366.99,
    imagen: "images/action3.jpg"
  },
  {
    id: "emberton-3",
    nombre: "Emberton",
    categoria: "parlantes",
    descripcion: "Parlante Bluetooth Portátil. Sonido envolvente de 360°, resistencia todoterreno y más de 32 horas de batería.",
    precio: 171.99,
    imagen: "images/emberton.jpg"
  },
  {
    id: "major-5",
    nombre: "Major V",
    categoria: "audifonos",
    descripcion: "Más de 100 horas de reproducción inalámbrica, sonido característico y diseño plegable icónico.",
    precio: 152.99,
    imagen: "images/major5.jpg"
  },

  

];
