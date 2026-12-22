// Interfaz de InfuCalc. No guarda ni envía datos: todo vive en memoria.
import { FARMACOS, concentracionPorMl, dosis, requierePeso, velocidadDesdeDosis, posicionEnRango } from "./calc.js";

const f = document.getElementById("f");
const $ = (id) => document.getElementById(id);
const num = (n) => { const v = parseFloat(f.elements[n].value); return Number.isFinite(v) ? v : 0; };
const fmt = (x, d) => x.toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d });
const decimales = (u) => (u === "U/min" ? 3 : u === "mg/kg/h" ? 3 : 2);
let actual = FARMACOS[0];

// Color de etiqueta por familia, según la norma de etiquetas de jeringa ISO 26825 (ver FUENTES.md).
const CLASES = {
  norepinefrina: ["vaso", "Vasopresor"], dopamina: ["vaso", "Vasopresor"], vasopresina: ["vaso", "Vasopresor"],
  midazolam: ["benzo", "Benzodiacepina"], fentanilo: ["opioide", "Opioide"], propofol: ["inductor", "Inductor"],
  dexmedetomidina: ["otro", "Sedante agonista α2"],
};
$("farmacos").innerHTML = FARMACOS.map((x, i) =>
  `<label class="c-${CLASES[x.id][0]}"><input type="radio" name="farmaco" value="${x.id}"${i === 0 ? " checked" : ""}><span>${x.nombre}<small>${CLASES[x.id][1]}</small></span></label>`).join("");

const DESLIZ = [...document.querySelectorAll(".desliz")];
const deslizador = (par) => DESLIZ.find((d) => d.dataset.par === par);

function cargarEstandar() {
  f.elements.cantidad.value = actual.prep.cantidad;
  f.elements.unidad.value = actual.prep.unidad;
  f.elements.volumen.value = actual.prep.volumen;
}

// Al cambiar de fármaco: la dosis deseada se borra (cambia la unidad) y el deslizador cubre el rango
// de referencia con margen; si no hay rango, uno razonable. El paso es "redondo" (0.1, 0.01, 0.001)
// para que el deslizador escriba cifras limpias: con tope/200 escribía 0.045000000000000006.
// No va en cargarEstandar: el botón de la preparación estándar no debe borrar la dosis escrita.
function configurarDosis() {
  const d = deslizador("dosisDeseada");
  const tope = actual.rango ? actual.rango[1] * 1.5 : 1;
  const paso = 10 ** Math.floor(Math.log10(tope / 100));
  const dec = Math.max(0, Math.round(-Math.log10(paso)));
  d.step = paso.toFixed(dec);
  d.max = (Math.round(tope / paso) * paso).toFixed(dec);
  f.elements.dosisDeseada.value = "";
}

function sincronizarDeslizadores() {
  for (const d of DESLIZ) {
    const v = num(d.dataset.par);
    if (v > Number(d.max)) d.max = String(d.dataset.par === "velocidad" ? Math.ceil(v / 10) * 10 : v);
    d.value = String(v);
  }
}

function render() {
  const modo = f.elements.modo.value;
  $("pres").textContent = actual.presentacion;
  const [clase, nombreClase] = CLASES[actual.id];
  document.querySelector(".bomba").dataset.clase = clase;
  $("etNombre").textContent = actual.nombre;
  $("etClase").textContent = nombreClase;
  $("ref").textContent = actual.dosis;
  $("fuente").textContent = actual.fuente;
  const usaPeso = requierePeso(actual);
  $("pesoL").hidden = !usaPeso;
  $("velL").hidden = modo !== "dosis";
  $("dosisL").hidden = modo !== "velocidad";
  $("uDosis").textContent = actual.unidadDosis;
  sincronizarDeslizadores();

  const unidad = f.elements.unidad.value;
  const conc = concentracionPorMl(num("cantidad"), unidad, num("volumen"));
  const uConc = unidad === "U" ? "U/ml" : "mcg/ml";
  const esEstandar = num("cantidad") === actual.prep.cantidad && unidad === actual.prep.unidad && num("volumen") === actual.prep.volumen;
  $("conc").textContent = conc > 0
    ? `Concentración: ${fmt(conc, conc < 10 ? 2 : 0)} ${uConc}. ${esEstandar ? `Preparación estándar ${actual.prep.diluyente}.` : "Preparación modificada por ti."}`
    : "Escribe la cantidad y el volumen de la preparación.";
  $("std").hidden = esEstandar;
  $("etConc").textContent = conc > 0 ? `${fmt(conc, conc < 10 ? 2 : 0)} ${uConc}` : "";
  $("prepResumen").textContent = conc > 0 ? `${fmt(num("cantidad"), 0)} ${unidad} en ${fmt(num("volumen"), 0)} ml${esEstandar ? "" : " (modificada)"}` : "";

  const unidadOk = (actual.unidadDosis === "U/min") === (unidad === "U");
  const v = num("velocidad"), p = num("peso"), dd = num("dosisDeseada");
  let falta = "";
  if (!unidadOk) falta = actual.unidadDosis === "U/min" ? "La vasopresina se prepara en unidades (U)." : "Este medicamento se prepara en mg o mcg, no en unidades.";
  else if (!(conc > 0)) falta = "Falta la preparación.";
  else if (modo === "dosis" && !(v > 0)) falta = "Escribe la velocidad de la bomba en ml/h.";
  else if (modo === "velocidad" && !(dd > 0)) falta = `Escribe la dosis que quieres dar en ${actual.unidadDosis}.`;
  else if (usaPeso && !(p > 0)) falta = "Escribe el peso del paciente.";

  if (falta) {
    $("valor").textContent = "—"; $("abs").textContent = ""; $("falta").textContent = falta;
    $("unidad").textContent = modo === "dosis" ? actual.unidadDosis : "ml/h";
    $("rango").hidden = true;
    goteo(0);
    return;
  }
  $("falta").textContent = "";

  let valorDosis;
  if (modo === "dosis") {
    const r = dosis(actual, conc, v, p);
    valorDosis = r.valor;
    $("unidad").textContent = actual.unidadDosis;
    $("valor").textContent = fmt(r.valor, decimales(actual.unidadDosis));
    goteo(v);
    $("abs").textContent = usaPeso ? `Equivale a ${fmt(r.absoluta, r.absoluta < 10 ? 2 : 1)} ${r.unidadAbs} para ${fmt(p, 1)} kg.` : `Equivale a ${fmt(r.absoluta, 2)} ${r.unidadAbs}.`;
  } else {
    valorDosis = dd;
    const vel = velocidadDesdeDosis(actual, conc, dd, p);
    $("unidad").textContent = "ml/h";
    goteo(vel);
    $("valor").textContent = fmt(vel, vel < 10 ? 2 : 1);
    $("abs").textContent = `Programa la bomba a esta velocidad para dar ${fmt(dd, decimales(actual.unidadDosis))} ${actual.unidadDosis}${usaPeso ? ` en un paciente de ${fmt(p, 1)} kg` : ""}.`;
  }
  rango(valorDosis);
}

// Barra con el rango de referencia (misma fuente que el texto de dosis) y dónde cae la dosis.
function rango(valor) {
  const pos = posicionEnRango(actual, valor);
  const caja = $("rango");
  if (!pos) {
    caja.hidden = false;
    caja.querySelector(".riel").hidden = true;
    $("rangoTxt").textContent = "La ficha técnica da la dosis en mcg/min y sin máximo, así que no se dibuja un rango.";
    caja.dataset.pos = "";
    return;
  }
  const [min, max] = actual.rango;
  const escala = Math.max(max * 1.5, valor * 1.05);
  caja.hidden = false;
  caja.querySelector(".riel").hidden = false;
  caja.dataset.pos = pos;
  caja.querySelector(".zona").style.left = `${(min / escala) * 100}%`;
  caja.querySelector(".zona").style.width = `${((max - min) / escala) * 100}%`;
  caja.querySelector(".marca").style.left = `${Math.min(100, (valor / escala) * 100)}%`;
  const u = actual.unidadDosis;
  const texto = { dentro: "Dentro", debajo: "Por debajo", arriba: "Por arriba" }[pos];
  // Cifras como en la fuente (2–50, 0.02–0.1) y la indicación cuando el rango es de una sola
  // (vasopresina: choque séptico; en el poscardiotomía la ficha permite hasta 0.1 U/min).
  const cifra = (x) => x.toLocaleString("es-MX", { maximumFractionDigits: 3 });
  const nota = actual.rangoNota ? ` en ${actual.rangoNota}` : "";
  $("rangoTxt").textContent = `${texto} del rango de referencia${nota} (${cifra(min)}–${cifra(max)} ${u}).`;
}

// Gotero: solo una referencia visual del ritmo; más velocidad, gotas más seguidas.
function goteo(vel) {
  const g = $("gota");
  if (!(vel > 0) || !Number.isFinite(vel)) { g.style.animationPlayState = "paused"; g.style.opacity = "0"; return; }
  g.style.opacity = "";
  g.style.animationPlayState = "running";
  g.style.animationDuration = `${Math.max(0.35, 3 - 0.75 * Math.log(vel + 1)).toFixed(2)}s`;
}

// Teclas de la bomba: suben o bajan el campo activo (velocidad o dosis) en pasos limpios.
document.querySelectorAll("[data-tecla]").forEach((b) => b.addEventListener("click", () => {
  const modo = f.elements.modo.value;
  const nombre = modo === "dosis" ? "velocidad" : "dosisDeseada";
  const paso = modo === "dosis" ? 0.1 : Number(deslizador("dosisDeseada").step);
  const dec = Math.max(0, Math.round(-Math.log10(paso)));
  const nuevo = Math.max(0, Math.round((num(nombre) + Number(b.dataset.tecla) * paso) / paso) * paso);
  f.elements[nombre].value = nuevo.toFixed(dec);
  f.elements[nombre].dispatchEvent(new Event("input", { bubbles: true }));
}));

f.addEventListener("change", (e) => {
  if (e.target.name === "farmaco") {
    actual = FARMACOS.find((x) => x.id === e.target.value);
    cargarEstandar();
    configurarDosis();
  }
  render();
});
f.addEventListener("input", render);
DESLIZ.forEach((d) => d.addEventListener("input", (e) => {
  e.stopPropagation();
  const campo = f.elements[d.dataset.par];
  campo.value = d.value;
  campo.dispatchEvent(new Event("input", { bubbles: true }));
}));
$("std").addEventListener("click", () => { cargarEstandar(); render(); });

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");

cargarEstandar();
configurarDosis();
render();
