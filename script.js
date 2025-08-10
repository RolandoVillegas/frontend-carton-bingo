/*******************************************************************************
    Definición de variables globales y constantes
*******************************************************************************/

/*  
    Variable card: almacenará los números del cartón. Será una matriz de cinco por cinco
    (25 elementos en total) y cada elemento (el equivalente a la casilla en el cartón de
    papel) contendrá un objeto. Cada objeto almacenará un número (o la cadena "gratis" si 
    se trata del elemento con índice(2,2)) y un valor booleano para registrar si la casilla
    está marcada o no.
*/
let carton = []; // matriz 5x5: { numero: number|null, marcado: boolean }

/*
    Constante RANGOS: arreglo de cinco elementos que almacena el rango de números posibles de cada columna
    del cartón. En el bingo de 75 bolillas, cada columna está encabezada por una letra de la palabra BINGO (es 
    decir, son cinco columnas, de allí la definición de la matriz cartón). A su vez, en cada columna
    solo pueden haber números únicos de un rango determinado. Ese rango está determinado por 
    los valores min y max en cada elemento del arreglo
*/
const RANGOS = [
  { min: 1, max: 15 }, // Columna de la letra B
  { min: 16, max: 30 }, // Columna de la letra I
  { min: 31, max: 45 }, // Columna de la letra N
  { min: 46, max: 60 }, // Columna de la letra G
  { min: 61, max: 75 }, // Columna de la letra O
];

/*
    Constante POS_CENTRO: se acuerdo a la definición del juego, la casilla central del cartón NO debe
    almacenar un número, sino que -según el enunciado del ejercicio- debe contener la palabra "gratis".
*/
const POS_CENTRO = { fila: 2, col: 2 };

/*
    Declaración de elementos que se recuperan del DOM.
*/
const bingoCard = document.querySelector("#bingo-card");
const btnNewCard = document.querySelector("#btn-new-card");
const btnVerify = document.querySelector("#btn-verify-card");

/*******************************************************************************
    Generación del cartón
*******************************************************************************/

/*
    Función numerosUnicosEnRango: genera tantos números aleatorios únicos como los indicados
    en el parámetro cantidad. Esos números aleatorios estarán entre los dos valores que se suministran
    como parámetro, ambos valores inclusive. 
*/
function numerosUnicosEnRango(min, max, cantidad) {
  const set = new Set(); // se utiliza set() para evitar duplicados.
  while (set.size < cantidad) {
    const n = Math.floor(Math.random() * (max - min + 1)) + min;
    set.add(n);
  }
  /*  Como set() guarda los números ordenados, los mezclo (previa conversión a un arreglo).
    Esto es para que los números en el cartón aparezcan desordenados, tal como aparece 
    en la realidad del juego
*/
  return Array.from(set).sort(() => Math.random() - 0.5);
}

/*
    Función generarCarton(): genera un cartón de 24 números (porque una casilla del cartón se destina a almacenar la
    palabra "gratis")
*/
function generarCarton() {
  /* Generación de columnas, de acuerdo al rango de cada una. */
  const columnas = RANGOS.map((rango, colIndex) => {
    const cantidad = colIndex === 2 ? 4 : 5; // La columna "N" (índice 2) guarda 4 números (debido a la palabra "gratis" en el centro del cartón)
    /* Llamada a la función que genera los números aleatorios */
    return numerosUnicosEnRango(rango.min, rango.max, cantidad);
  });

  /* Armado de la matriz por filas */
  const nuevo = Array.from({ length: 5 }, () => Array(5).fill(null));

  for (let col = 0; col < 5; col++) {
    let idx = 0;
    for (let fila = 0; fila < 5; fila++) {
      if (fila === POS_CENTRO.fila && col === POS_CENTRO.col) {
        nuevo[fila][col] = { numero: null, marcado: true }; // Casilla central con palabra "gratis".
      } else {
        const numero = columnas[col][idx++];
        nuevo[fila][col] = { numero, marcado: false };
      }
    }
  }

  /* Guardo el cartón en una variable */
  carton = nuevo;
  /* Llamo a la función para guardar el cartón en localStorage*/
  saveCard();
}

/*******************************************************************************
    Mostrar el cartón en pantalla (renderizar)
*******************************************************************************/

function renderizarCarton() {
  // Limpiar el contenedor
  bingoCard.innerHTML = "";

  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const celda = carton[row][col];

      const square = document.createElement("div");
      square.classList.add("square");
      square.setAttribute("role", "gridcell");
      square.setAttribute("data-row", String(row));
      square.setAttribute("data-col", String(col));
      square.setAttribute("tabindex", "0");
      square.setAttribute("aria-pressed", String(celda.marcado));

      if (row === POS_CENTRO.fila && col === POS_CENTRO.col) {
        square.classList.add("free", "marked");
        square.textContent = "gratis";
      } else {
        square.textContent = String(celda.numero);
        if (celda.marcado) square.classList.add("marked");

        // Eventos
        square.addEventListener("click", marcarNumero);
        square.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            marcarNumero({ target: square });
          }
        });
      }

      // Cada casilla se agrega al grid
      bingoCard.appendChild(square);
    }
  }
}

/*******************************************************************************
    Función marcarNumero(): función para manejar qué hacer cuando el usuario
    hace clic en una casilla del cartón. Alterna el estado de la casilla (si estaba
    marcada la desmarca y viceversa), a menos que sea la casilla central del cartón
    (la que tiene la palabra "gratis").
*******************************************************************************/

function marcarNumero(event) {
  const target = event.target.closest(".square");   // Tomo el elemento que recibió el clic
  if (!target) return;                              // a menos que no encuentre nada, en este caso retorna.

  /* Obtengo la posición de la casilla*/
  const fila = Number(target.getAttribute("data-row"));
  const col = Number(target.getAttribute("data-col"));

  // Evito cambios en la casilla del centro ("gratis").
  if (fila === POS_CENTRO.fila && col === POS_CENTRO.col) return;

  // Intercambio el estado.
  carton[fila][col].marcado = !carton[fila][col].marcado;

  // Lo reflejo en la pantalla.
  target.classList.toggle("marked");
  target.setAttribute("aria-pressed", String(carton[fila][col].marcado));

  // Por último, guardar el estado del cartón.
  saveCard();
}

/*******************************************************************************
    Funciones para verificar si hay una línea de BINGO en el cartón
*******************************************************************************/
function filaCompleta(i) {
  return carton[i].every((c) => c.marcado);
}

function columnaCompleta(j) {
  for (let i = 0; i < 5; i++) {
    if (!carton[i][j].marcado) return false;
  }
  return true;
}

function diagonalPrincipalCompleta() {
  for (let i = 0; i < 5; i++) {
    if (!carton[i][i].marcado) return false;
  }
  return true;
}

function diagonalSecundariaCompleta() {
  for (let i = 0; i < 5; i++) {
    const j = 4 - i;
    if (!carton[i][j].marcado) return false;
  }
  return true;
}
/* Esta es la función que se llama desde un botón para verificar si hay una línea de BINGO */
function verificarBingo() {
  for (let i = 0; i < 5; i++) if (filaCompleta(i)) return true;
  for (let j = 0; j < 5; j++) if (columnaCompleta(j)) return true;
  if (diagonalPrincipalCompleta()) return true;
  if (diagonalSecundariaCompleta()) return true;
  return false;
}

/*******************************************************************************
    Rutinas para guardar el cartón en localStorage
*******************************************************************************/
const STORAGE_KEY = "bingoCard";

function saveCard() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(carton));
  } catch (e) {
    // Si no se pudo guardar el cartón, se emite un mensaje de error en la consola
    console.log("No se pudo guardar el cartón en localStorage:", e);
  }
}

function loadCard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return isValidCard(data) ? data : null;
  } catch (e) {
    console.log("No se pudo leer el cartón de localStorage:", e);
    return null;
  }
}

function isValidCard(data) {
  // Validación mínima: 5x5, cada celda objeto con numero o null y marcado booleano
  if (!Array.isArray(data) || data.length !== 5) return false;
  for (let i = 0; i < 5; i++) {
    if (!Array.isArray(data[i]) || data[i].length !== 5) return false;
    for (let j = 0; j < 5; j++) {
      const c = data[i][j];
      if (!c || typeof c.marcado !== "boolean") return false;
      const numOk =
        c.numero === null ||
        (Number.isInteger(c.numero) && c.numero >= 1 && c.numero <= 75);
      if (!numOk) return false;
    }
  }
  return true;
}

// ============================
// Inicialización
// ============================
function inicializar() {
  const cargado = loadCard();
  if (cargado) {
    carton = cargado;
  } else {
    generarCarton(); // esto también hace saveCard()
  }

  renderizarCarton();

  btnNewCard?.addEventListener("click", () => {
    generarCarton(); // guarda automáticamente
    renderizarCarton();
  });

  btnVerify?.addEventListener("click", () => {
    const ok = verificarBingo();
    alert(
      ok
        ? "¡Hay BINGO en la sala! Gritalo fuerte y reclamá tu premio"
        : "No tenés línea, todavía. Seguí jugando y ¡suerte!"
    );
  });
}

document.addEventListener("DOMContentLoaded", inicializar);
