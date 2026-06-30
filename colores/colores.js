const lienzoJuego = document.getElementById("gameCanvas");
const contexto = lienzoJuego.getContext("2d");

lienzoJuego.width = 550;
lienzoJuego.height = 500;

const FILAS = 5;
const COLUMNAS = 9;
const RADIO_BURBUJA = 28;
const coloresBurbuja = ["rojo", "azul", "verde", "amarillo", "morado"];
const mapaColores = {
  rojo: "red",
  azul: "blue",
  verde: "green",
  amarillo: "yellow",
  morado: "purple"
};

let campoDeBurbujas = [];
let burbujaLanzadora = { x: lienzoJuego.width / 2, y: lienzoJuego.height - 50, color: obtenerColorAleatorio() };
let burbujaActiva = null;
let anguloApuntado = Math.PI / 2;
let puntuacion = 0;

// Cargar sonidos
const sonidosBurbuja = {
  rojo: new Audio("sounds/red.mp3"),
  azul: new Audio("sounds/blue.mp3"),
  verde: new Audio("sounds/green.mp3"),
  amarillo: new Audio("sounds/yellow.mp3"),
  morado: new Audio("sounds/purple.mp3")
};

// Sonido de derrota
const sonidoDerrota = new Audio("sounds/game_over.mp3");

// Sonido de fondo 
const sonidoFondo = new Audio("sounds/background.mp3");
sonidoFondo.loop = true;
sonidoFondo.volume = 0.3; 

// Botón para pausar música de fondo
const botonMusica = document.getElementById("toggleMusic");
if (botonMusica) {
  botonMusica.onclick = () => {
    if (sonidoFondo.paused) {
      sonidoFondo.play();
    } else {
      sonidoFondo.pause();
    }
  };
}

// Temporizador de bajada
let intervaloBajada = null;
let tiempoRestante = 5;

// Desbloquear sonido en primer click
document.addEventListener("click", () => {
  Object.values(sonidosBurbuja).forEach(sonido => {
    sonido.muted = false;
  });
  sonidoDerrota.muted = false;
  sonidoFondo.muted = false;
  sonidoFondo.play().catch(() => {});
}, { once: true });

// ---------------- FUNCIONES PRINCIPALES ----------------

function obtenerColorAleatorio() {
  return coloresBurbuja[Math.floor(Math.random() * coloresBurbuja.length)];
}

function reproducirSonidoColor(color) {
  const sonido = sonidosBurbuja[color];
  if (sonido) {
    sonido.pause();
    sonido.currentTime = 0;
    sonido.play().catch(e => console.warn("Error de reproducción:", e));
  }
}

function mostrarNombreColor(color) {
  const display = document.getElementById("colorDisplay");
  const nombreEnIngles = mapaColores[color];

  if (nombreEnIngles) {
    display.textContent = nombreEnIngles.toUpperCase();
    display.style.color = mapaColores[color]; 
    display.style.opacity = "1";

    setTimeout(() => {
      display.style.opacity = "0";
    }, 2000);
  }
}

function crearCampoDeBurbujas() {
  const espacioX = RADIO_BURBUJA * 2;
  const espacioY = RADIO_BURBUJA * Math.sqrt(3); 

  for (let fila = 0; fila < FILAS; fila++) {
    for (let columna = 0; columna < COLUMNAS; columna++) {
      let x = columna * espacioX + RADIO_BURBUJA;
      let y = fila * espacioY + RADIO_BURBUJA;

      if (fila % 2 !== 0) {
        x += RADIO_BURBUJA;
      }
      campoDeBurbujas.push({
        x,
        y,
        radio: RADIO_BURBUJA,
        color: obtenerColorAleatorio(),
        opacidad: 1,
        caida: false,
        velocidadY: 0
      });
    }
  }
}

function dibujarBurbujas() {
  campoDeBurbujas.forEach(burbuja => {
    contexto.globalAlpha = burbuja.opacidad;
    contexto.beginPath();
    contexto.arc(burbuja.x, burbuja.y, burbuja.radio, 0, Math.PI * 2);
    contexto.fillStyle = mapaColores[burbuja.color];
    contexto.fill();
    contexto.closePath();
  });
  contexto.globalAlpha = 1;
}

function dibujarBurbujaLanzadora() {
  if (burbujaActiva) {
    contexto.beginPath();
    contexto.arc(burbujaActiva.x, burbujaActiva.y, RADIO_BURBUJA, 0, Math.PI * 2);
    contexto.fillStyle = mapaColores[burbujaActiva.color];
    contexto.fill();
    contexto.closePath();
  } else {
    contexto.beginPath();
    contexto.arc(burbujaLanzadora.x, burbujaLanzadora.y, RADIO_BURBUJA, 0, Math.PI * 2);
    contexto.fillStyle = mapaColores[burbujaLanzadora.color];
    contexto.fill();
    contexto.closePath();
  }
}

function dibujarLineaDeApunte() {
  let finX = burbujaLanzadora.x + Math.cos(anguloApuntado) * 100;
  let finY = burbujaLanzadora.y - Math.sin(anguloApuntado) * 100;
  contexto.beginPath();
  contexto.moveTo(burbujaLanzadora.x, burbujaLanzadora.y);
  contexto.lineTo(finX, finY);
  contexto.strokeStyle = "black";
  contexto.stroke();
}

function lanzarBurbuja() {
  if (!burbujaActiva) {
    burbujaActiva = {
      x: burbujaLanzadora.x,
      y: burbujaLanzadora.y,
      color: burbujaLanzadora.color,
      velocidadX: Math.cos(anguloApuntado) * 6,
      velocidadY: -Math.sin(anguloApuntado) * 6
    };
    tiempoRestante = 5;
    mostrarTiempoRestante();
  }
}

function animarEliminacionBurbujas(combinacion) {
  let primerColor = combinacion[0].color;
  let intervalo = setInterval(() => {
    combinacion.forEach(burbuja => {
      burbuja.opacidad -= 0.1;
    });

    if (combinacion.every(b => b.opacidad <= 0)) {
      reproducirSonidoColor(primerColor);
      mostrarNombreColor(primerColor);
      puntuacion += combinacion.length * 10;
      campoDeBurbujas = campoDeBurbujas.filter(b => !combinacion.includes(b));
      actualizarPuntuacion();
      clearInterval(intervalo);

      eliminarBurbujasFlotantes(); 
    }
  }, 50);
}

function moverBurbujaActiva() {
  if (burbujaActiva) {
    burbujaActiva.x += burbujaActiva.velocidadX;
    burbujaActiva.y += burbujaActiva.velocidadY;

    if (burbujaActiva.x - RADIO_BURBUJA < 0 || burbujaActiva.x + RADIO_BURBUJA > lienzoJuego.width) {
      burbujaActiva.velocidadX *= -1;
    }

    if (burbujaActiva.y - RADIO_BURBUJA <= 0 || comprobarColision(burbujaActiva)) {
      campoDeBurbujas.push({
        x: burbujaActiva.x,
        y: burbujaActiva.y,
        color: burbujaActiva.color,
        radio: RADIO_BURBUJA,
        opacidad: 1,
        caida: false,
        velocidadY: 0
      });
      let nuevaBurbuja = campoDeBurbujas[campoDeBurbujas.length - 1];
      let combinacion = encontrarCombinacion(nuevaBurbuja);
      if (combinacion.length >= 3) {
        animarEliminacionBurbujas(combinacion);
      }
      burbujaLanzadora.color = obtenerColorAleatorio();
      burbujaActiva = null;
    }
  }
}

function comprobarColision(burbuja) {
  return campoDeBurbujas.some(b => {
    let dx = burbuja.x - b.x;
    let dy = burbuja.y - b.y;
    return Math.sqrt(dx * dx + dy * dy) < RADIO_BURBUJA * 2;
  });
}

function encontrarCombinacion(burbujaInicial) {
  let pila = [burbujaInicial];
  let combinacion = [];
  let color = burbujaInicial.color;

  while (pila.length > 0) {
    let actual = pila.pop();
    if (!combinacion.includes(actual)) {
      combinacion.push(actual);

      let vecinos = campoDeBurbujas.filter(b => {
        let dx = actual.x - b.x;
        let dy = actual.y - b.y;
        return Math.sqrt(dx * dx + dy * dy) < RADIO_BURBUJA * 2.2 && b.color === color;
      });

      pila.push(...vecinos);
    }
  }
  return combinacion;
}

function eliminarBurbujasFlotantes() {
  const conectadas = new Set();
  let minY = Math.min(...campoDeBurbujas.map(b => b.y));
  const margen = 2; 

  campoDeBurbujas.forEach(burbuja => {
    if (Math.abs(burbuja.y - minY) < margen) {
      buscarConectadas(burbuja, conectadas);
    }
  });

  const flotantes = campoDeBurbujas.filter(b => !conectadas.has(b));

  flotantes.forEach(burbuja => {
    burbuja.caida = true;
    burbuja.velocidadY = 4 + Math.random() * 2;
  });
}


function buscarConectadas(burbuja, conectadas) {
  const pila = [burbuja];
  while (pila.length > 0) {
    const actual = pila.pop();
    if (!conectadas.has(actual)) {
      conectadas.add(actual);

      const vecinos = campoDeBurbujas.filter(b => {
        const dx = actual.x - b.x;
        const dy = actual.y - b.y;
        return Math.sqrt(dx * dx + dy * dy) < RADIO_BURBUJA * 2.2;
      });

      pila.push(...vecinos);
    }
  }
}

function bajarBurbujas() {
  campoDeBurbujas.forEach(burbuja => {
    burbuja.y += RADIO_BURBUJA * Math.sqrt(3);
  });

  if (campoDeBurbujas.some(b => b.y + RADIO_BURBUJA >= lienzoJuego.height)) {
    mostrarDerrota();
  } else {
    eliminarBurbujasFlotantes(); 
  }
}

function mostrarDerrota() {
  campoDeBurbujas = [];
  burbujaActiva = null;

  contexto.clearRect(0, 0, lienzoJuego.width, lienzoJuego.height);

  contexto.font = "48px Arial";
  contexto.fillStyle = "red";
  contexto.textAlign = "center";
  contexto.fillText("¡Game Over!", lienzoJuego.width / 2, lienzoJuego.height / 2);

  sonidoDerrota.play();

  setTimeout(() => {
    cancelAnimationFrame(actualizar);
    sonidoFondo.pause();
  }, 500);
}

function actualizarPuntuacion() {
  const marcador = document.getElementById('scoreboard');
  if (marcador) {
    marcador.textContent = `Puntuación: ${puntuacion}`;
  }
}

// ---------------- TEMPORIZADOR DE BAJADA ----------------

function iniciarTemporizadorBajada() {
  if (intervaloBajada) clearInterval(intervaloBajada);
  tiempoRestante = 5;
  intervaloBajada = setInterval(() => {
    tiempoRestante--;
    mostrarTiempoRestante();
    if (tiempoRestante <= 0) {
      bajarBurbujas();
      tiempoRestante = 5;
    }
  }, 1000);
}

function mostrarTiempoRestante() {
  let timer = document.getElementById("timer");
  if (!timer) {
    timer = document.createElement("div");
    timer.id = "timer";
    timer.className = "timer"; 
    document.body.appendChild(timer);
  }
  timer.textContent = `Baja en: ${tiempoRestante}s`;
}

// ---------------- LOOP ----------------

function dibujar() {
  contexto.clearRect(0, 0, lienzoJuego.width, lienzoJuego.height);
  dibujarBurbujas();
  dibujarBurbujaLanzadora();
  dibujarLineaDeApunte();
  moverBurbujaActiva();
  moverBurbujasFlotantes();
}

function moverBurbujasFlotantes() {
  // Mueve y elimina burbujas en caída
  for (let i = campoDeBurbujas.length - 1; i >= 0; i--) {
    const burbuja = campoDeBurbujas[i];
    if (burbuja.caida) {
      burbuja.y += burbuja.velocidadY;
      burbuja.velocidadY += 0.3; 

      if (burbuja.y - burbuja.radio > lienzoJuego.height) {
        campoDeBurbujas.splice(i, 1); 
      }
    }
  }
}

function actualizar() {
  dibujar();
  requestAnimationFrame(actualizar);
}

// ---------------- EVENTOS ----------------

lienzoJuego.addEventListener("mousemove", (evento) => {
  let dx = evento.offsetX - burbujaLanzadora.x;
  let dy = burbujaLanzadora.y - evento.offsetY;
  anguloApuntado = Math.atan2(dy, dx);
});

lienzoJuego.addEventListener("click", lanzarBurbuja);

// ---------------- INICIO ----------------

crearCampoDeBurbujas();
actualizar();
iniciarTemporizadorBajada();
mostrarTiempoRestante();