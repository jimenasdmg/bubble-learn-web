const lienzoJuego = document.getElementById("lienzoJuego");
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

const nombresNumeros = {
  1: "ONE", 2: "TWO", 3: "THREE", 4: "FOUR", 5: "FIVE",
  6: "SIX", 7: "SEVEN", 8: "EIGHT", 9: "NINE", 10: "TEN",
  11: "ELEVEN", 12: "TWELVE", 13: "THIRTEEN", 14: "FOURTEEN", 15: "FIFTEEN"
};

let campoDeBurbujas = [];
let burbujaLanzadora = { x: lienzoJuego.width / 2, y: lienzoJuego.height - 50, color: obtenerColorAleatorio() };
let burbujaActiva = null;
let anguloApuntado = Math.PI / 2;
let puntuacion = 0;
let intervaloBajada = null;
let tiempoRestante = 5;


const sonidosNumeros = {};
for (let i = 1; i <= 15; i++) {
  sonidosNumeros[i] = new Audio(`sounds/${i}.mp3`);
}

const sonidoDerrota = new Audio("sounds/game_over.mp3");

Object.values(sonidosNumeros).forEach(sonido => {
  sonido.muted = false;
});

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

// ---------------- FUNCIONES PRINCIPALES ----------------

function obtenerColorAleatorio() {
  return coloresBurbuja[Math.floor(Math.random() * coloresBurbuja.length)];
}

function reproducirSonidoNumero(numero) {
  const sonido = sonidosNumeros[numero];
  if (sonido) {
    sonido.pause();
    sonido.currentTime = 0;
    sonido.play().catch(e => console.warn("Error al reproducir número:", e));
  }
}

function mostrarNumeroEnIngles(numero) {
  const display = document.getElementById("colorDisplay");
  const nombre = nombresNumeros[numero];
  if (nombre) {
    display.classList.remove("oculto");
    setTimeout(() => display.classList.add("oculto"), 2000);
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
        opacidad: 1
      });
    }
  }
}

function dibujarBurbujas() {
  campoDeBurbujas.forEach(burbuja => {
    if (burbuja.opacidad > 0) {
      contexto.globalAlpha = burbuja.opacidad;
      contexto.beginPath();
      contexto.arc(burbuja.x, burbuja.y, burbuja.radio, 0, Math.PI * 2);
      contexto.fillStyle = mapaColores[burbuja.color];
      contexto.fill();
      contexto.closePath();
    }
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
        opacidad: 1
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
    if (b.opacidad === 0) return false; 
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
        if (b.opacidad === 0) return false;
        let dx = actual.x - b.x;
        let dy = actual.y - b.y;
        return Math.sqrt(dx * dx + dy * dy) < RADIO_BURBUJA * 2.2 && b.color === color;
      });      

      pila.push(...vecinos);
    }
  }
  return combinacion;
}

function comprobarCombinaciones() {
  let visitadas = new Set();
  let combinaciones = [];

  campoDeBurbujas.forEach(burbuja => {
    if (!visitadas.has(burbuja)) {
      let combinacion = encontrarCombinacion(burbuja);
      if (combinacion.length >= 3) {
        combinaciones.push(combinacion);
        combinacion.forEach(b => visitadas.add(b));
      }
    }
  });

  combinaciones.forEach(combinacion => animarEliminacionBurbujas(combinacion));
}

// Función para buscar burbujas conectadas al techo 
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

// Eliminar burbujas flotantes  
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

// efecto caida de burbujas
function moverBurbujasFlotantes() {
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
  if (campoDeBurbujas.some(b => !b.caida && b.y + RADIO_BURBUJA >= lienzoJuego.height)) {
    mostrarDerrota();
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

// Temporizador de bajada
function iniciarTemporizadorBajada() {
  if (intervaloBajada) clearInterval(intervaloBajada);
  tiempoRestante = 5;
  intervaloBajada = setInterval(() => {
    tiempoRestante--;
    mostrarTiempoRestante();
    if (tiempoRestante <= 0) {
      bajarBurbujas();
      tiempoRestante = 5;
      mostrarTiempoRestante();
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

//Mostrar derrota
function mostrarDerrota() {
  campoDeBurbujas = [];
  burbujaActiva = null;
  if (intervaloBajada) clearInterval(intervaloBajada);

  contexto.clearRect(0, 0, lienzoJuego.width, lienzoJuego.height);

  contexto.font = "48px Arial";
  contexto.fillStyle = "red";
  contexto.textAlign = "center";
  contexto.fillText("¡Game Over!", lienzoJuego.width / 2, lienzoJuego.height / 2);

  sonidoDerrota.play();
}

function animarEliminacionBurbujas(combinacion) {
  let primerColor = combinacion[0].color;
  let cantidad = combinacion.length;
  let pasos = 10;
  let pasoActual = 0;

  const animacion = setInterval(() => {
    pasoActual++;

    combinacion.forEach(burbuja => {
      burbuja.opacidad = Math.max(0, 1 - pasoActual / pasos);
    });

    if (pasoActual >= pasos) {
      clearInterval(animacion);

      if (cantidad <= 10) {
        reproducirSonidoNumero(cantidad);
        mostrarNumeroEnIngles(cantidad);
      }

      campoDeBurbujas = campoDeBurbujas.filter(b => !combinacion.includes(b));

      puntuacion += cantidad * 10;
      actualizarPuntuacion();
      eliminarBurbujasFlotantes();
    }
  }, 50);
}

function actualizarPuntuacion() {
  document.getElementById('scoreboard').textContent = `Puntuación: ${puntuacion}`;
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

function iniciarJuegoNumeros() {
  console.log("Modo Numeros iniciado");
  campoDeBurbujas = [];
  puntuacion = 0;
  actualizarPuntuacion();
  crearCampoDeBurbujas();
  actualizar();
  iniciarTemporizadorBajada(); 
  mostrarTiempoRestante();     
}

// ---------------- EVENTOS ----------------

lienzoJuego.addEventListener("mousemove", (evento) => {
  let dx = evento.offsetX - burbujaLanzadora.x;
  let dy = burbujaLanzadora.y - evento.offsetY;
  anguloApuntado = Math.atan2(dy, dx);
});

lienzoJuego.addEventListener("click", lanzarBurbuja);

function actualizar() {
  dibujar();
  requestAnimationFrame(actualizar);
}

iniciarJuegoNumeros();