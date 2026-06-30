const lienzoMatematico = document.getElementById("gameCanvas");
const contextoMatematico = lienzoMatematico.getContext("2d");

// Tamaño del canvas
lienzoMatematico.width = 1000;
lienzoMatematico.height = 300;

// Obtener los elementos HTML existentes
const entradaRespuesta = document.querySelector("#controls input");
const botonEnviar = document.querySelector("#controls button");

// Crear el feedback visual
const retroalimentacion = document.createElement("div");
retroalimentacion.className = "feedback";
document.querySelector("#controls").appendChild(retroalimentacion);

// Variables del juego
const RADIO_BASE = 20;
let respuestaCorrecta, burbujasMatematicas = [];
let operadorActual = "+";

// Cargar los sonidos
const sonidoBurbuja = new Audio('sounds/pop.mp3');
const sonidoCorrecto = new Audio('sounds/success.mp3');
const sonidoIncorrecto = new Audio('sounds/fail.mp3');

let sonidosDesbloqueados = false;
document.addEventListener("click", () => {
  sonidosDesbloqueados = true;
}, { once: true });

// Cargar la música de fondo
const musicaFondo = new Audio('sounds/background.mp3');
musicaFondo.loop = true;
musicaFondo.volume = 0.3;

// --- Permitir música solo tras interacción del usuario ---
let musicaDesbloqueada = false;
document.addEventListener("click", () => {
  if (!musicaDesbloqueada) {
    musicaDesbloqueada = true;
    if (!musicaFondo.paused) {
      musicaFondo.play();
    }
  }
}, { once: true });

// Función para reproducir el sonido de romper burbujas
function reproducirSonidoBurbuja() {
  if (!sonidosDesbloqueados) return;
  sonidoBurbuja.currentTime = 0;
  sonidoBurbuja.play();
}

// Función para generar colores pastel aleatorios
function colorPastelAleatorio() {
  const h = Math.floor(Math.random() * 360);
  return `hsl(${h}, 70%, 85%)`;
}

// Generar un problema matemático (suma o resta)
function generarProblemaMatematico() {
  operadorActual = Math.random() < 0.5 ? "+" : "-";
  let a, b;

  if (operadorActual === "+") {
    a = Math.floor(Math.random() * 9) + 1;
    b = Math.floor(Math.random() * 9) + 1;
    respuestaCorrecta = a + b;
  } else {
    a = Math.floor(Math.random() * 9) + 1;
    b = Math.floor(Math.random() * a) + 1;
    respuestaCorrecta = a - b;
  }

  burbujasMatematicas = [];
  const total = a + b + 1;
  const espacio = lienzoMatematico.width / (total + 1);
  let idx = 1;
  const burbujaY = lienzoMatematico.height / 2;
  for (let i = 0; i < a; i++, idx++) {
    burbujasMatematicas.push({ x: espacio * idx, y: burbujaY, texto: "", color: colorPastelAleatorio(), escala: 0, sonidoReproducido: false });
  }
  burbujasMatematicas.push({ x: espacio * idx, y: burbujaY, texto: operadorActual, color: "#FFD966", escala: 0, sonidoReproducido: false });
  idx++;
  for (let i = 0; i < b; i++, idx++) {
    burbujasMatematicas.push({ x: espacio * idx, y: burbujaY, texto: "", color: colorPastelAleatorio(), escala: 0, sonidoReproducido: false });
  }
}

// Dibujar las burbujas matemáticas
function dibujarMatematicas() {
  limpiarLienzo(contextoMatematico);
  burbujasMatematicas.forEach(b => {
    if (b.escala < 1) {
      b.escala += 0.1;
    }
    const radio = RADIO_BASE * b.escala;
    contextoMatematico.beginPath();
    contextoMatematico.arc(b.x, b.y, radio, 0, Math.PI * 2);
    contextoMatematico.fillStyle = b.color;
    contextoMatematico.fill();
    contextoMatematico.lineWidth = 2;
    contextoMatematico.strokeStyle = "#555";
    contextoMatematico.stroke();
    if (b.texto === "+" || b.texto === "-") {
      contextoMatematico.fillStyle = "#444";
      contextoMatematico.font = `${50 * b.escala}px Arial`;
      contextoMatematico.textAlign = "center";
      contextoMatematico.textBaseline = "middle";
      contextoMatematico.fillText(b.texto, b.x, b.y);
    }

    // Reproducir sonido cuando la burbuja se rompe
    if (!b.sonidoReproducido && b.escala >= 1) {
      reproducirSonidoBurbuja();
      b.sonidoReproducido = true;
    }
  });
  requestAnimationFrame(dibujarMatematicas);
}

// Limpiar el canvas
function limpiarLienzo(ctx) {
  ctx.clearRect(0, 0, lienzoMatematico.width, lienzoMatematico.height);
}

// Botón para pausar música de fondo
const botonMusica = document.getElementById("toggleMusic");
botonMusica.onclick = () => {
  if (!musicaDesbloqueada) {
    musicaDesbloqueada = true;
  }
  if (musicaFondo.paused) {
    musicaFondo.play();
  } else {
    musicaFondo.pause();
  }
};

// Manejar la respuesta del usuario
botonEnviar.onclick = () => {
  const valor = parseInt(entradaRespuesta.value, 10);
  if (valor === respuestaCorrecta) {
    if (sonidosDesbloqueados) {
      sonidoCorrecto.currentTime = 0;
      sonidoCorrecto.play();
    }
    retroalimentacion.style.color = "green";
    retroalimentacion.textContent = "¡Correcto!";
    setTimeout(() => {
      retroalimentacion.textContent = "";
      entradaRespuesta.value = "";
      generarProblemaMatematico();
    }, 1000);
  } else {
    if (sonidosDesbloqueados) {
      sonidoIncorrecto.currentTime = 0;
      sonidoIncorrecto.play();
    }
    retroalimentacion.style.color = "red";
    retroalimentacion.textContent = "Intenta de nuevo...";
  }
};

// Iniciar el juego
generarProblemaMatematico();
dibujarMatematicas();