// Interfaz de InfuCalc. No guarda ni envía datos: todo vive en memoria.
import { FARMACOS, concentracionPorMl, dosis, requierePeso } from "./calc.js";

const f = document.getElementById("f");
const $ = (id) => document.getElementById(id);
const num = (n) => { const v = parseFloat(f.elements[n].value); return Number.isFinite(v) ? v : 0; };
const fmt = (x, d) => x.toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d });
const decimales = (u) => (u === "U/min" ? 3 : u === "mg/kg/h" ? 3 : 2);
let actual = FARMACOS[0];

$("farmacos").innerHTML = FARMACOS.map((x, i) =>
  `<label><input type="radio" name="farmaco" value="${x.id}"${i === 0 ? " checked" : ""}><span>${x.nombre}</span></label>`).join("");

function cargarEstandar() {
  f.elements.cantidad.value = actual.prep.cantidad;
  f.elements.unidad.value = actual.prep.unidad;
  f.elements.volumen.value = actual.prep.volumen;
}

function render() {
  $("pres").textContent = actual.presentacion;
  $("ref").textContent = actual.dosis;
  $("fuente").textContent = actual.fuente;
  const usaPeso = requierePeso(actual);
  $("pesoL").hidden = !usaPeso;

  const unidad = f.elements.unidad.value;
  const conc = concentracionPorMl(num("cantidad"), unidad, num("volumen"));
  const uConc = unidad === "U" ? "U/ml" : "mcg/ml";
  const esEstandar = num("cantidad") === actual.prep.cantidad && unidad === actual.prep.unidad && num("volumen") === actual.prep.volumen;
  $("conc").textContent = conc > 0
    ? `Concentración: ${fmt(conc, conc < 10 ? 2 : 0)} ${uConc}. ${esEstandar ? `Preparación estándar en ${actual.prep.diluyente}.` : "Preparación modificada por ti."}`
    : "Escribe la cantidad y el volumen de la preparación.";
  $("std").hidden = esEstandar;

  const unidadOk = (actual.unidadDosis === "U/min") === (unidad === "U");
  const v = num("velocidad"), p = num("peso");
  let falta = "";
  if (!unidadOk) falta = actual.unidadDosis === "U/min" ? "La vasopresina se prepara en unidades (U)." : "Este medicamento se prepara en mg o mcg, no en unidades.";
  else if (!(conc > 0)) falta = "Falta la preparación.";
  else if (!(v > 0)) falta = "Escribe la velocidad de la bomba en ml/h.";
  else if (usaPeso && !(p > 0)) falta = "Escribe el peso del paciente.";

  $("unidad").textContent = actual.unidadDosis;
  if (falta) {
    $("valor").textContent = "—"; $("abs").textContent = ""; $("falta").textContent = falta;
    return;
  }
  const r = dosis(actual, conc, v, p);
  $("falta").textContent = "";
  $("valor").textContent = fmt(r.valor, decimales(actual.unidadDosis));
  $("abs").textContent = usaPeso ? `Equivale a ${fmt(r.absoluta, r.absoluta < 10 ? 2 : 1)} ${r.unidadAbs} para ${fmt(p, 1)} kg.` : `Equivale a ${fmt(r.absoluta, 2)} ${r.unidadAbs}.`;
}

f.addEventListener("change", (e) => {
  if (e.target.name === "farmaco") {
    actual = FARMACOS.find((x) => x.id === e.target.value);
    cargarEstandar();
  }
  render();
});
f.addEventListener("input", render);
$("std").addEventListener("click", () => { cargarEstandar(); render(); });

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");

cargarEstandar();
render();
