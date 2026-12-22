// Prueba de la interfaz con jsdom. Requiere jsdom (npm i jsdom).
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, "..");
const { JSDOM } = createRequire(process.env.JSDOM_FROM || import.meta.url)("jsdom");
const dom = new JSDOM(readFileSync(join(web, "index.html"), "utf8"), { url: "http://localhost/" });
const w = dom.window;
for (const k of ["window", "document", "navigator", "location", "Event"]) Object.defineProperty(globalThis, k, { value: k === "window" ? w : w[k], configurable: true });
await import(pathToFileURL(join(web, "app.js")).href);
const $ = (id) => w.document.getElementById(id);
const f = $("f");
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log("FALLA:", m, "|", $("valor").textContent, $("falta").textContent); } };
const set = (n, v) => { f.elements[n].value = String(v); f.elements[n].dispatchEvent(new w.Event("input", { bubbles: true })); };
const elegir = (id) => { const r = f.querySelector(`input[value="${id}"]`); r.checked = true; r.dispatchEvent(new w.Event("change", { bubbles: true })); };
const valor = () => Number($("valor").textContent.replace(",", ""));

ok($("valor").textContent === "—" && /velocidad/.test($("falta").textContent), "pide velocidad");
set("velocidad", 10); set("peso", 70);
ok(Math.abs(valor() - 0.19) < 1e-9, "NE 10 ml/h 70 kg = 0.19 mcg/kg/min");
ok(/13[.,]3 mcg\/min/.test($("abs").textContent), "NE mcg/min");

elegir("dopamina");
ok(Math.abs(valor() - 3.81) < 1e-9, "DA = 3.81 mcg/kg/min (original daba 4.76)");
elegir("fentanilo");
ok($("unidad").textContent === "mcg/kg/h" && Math.abs(valor() - 1.43) < 1e-9, "fentanilo en mcg/kg/h");
elegir("vasopresina");
ok($("pesoL").hidden, "vasopresina sin peso");
set("velocidad", 6);
ok($("unidad").textContent === "U/min" && Math.abs(valor() - 0.04) < 1e-9, "VP 0.040 U/min");
elegir("midazolam"); set("velocidad", 10);
ok($("unidad").textContent === "mg/kg/h" && Math.abs(valor() - 0.214) < 1e-9, "MDZ mg/kg/h");
// preparación modificada
set("volumen", 100);
ok(Math.abs(valor() - 0.429) < 1e-9 && /modificada/.test($("conc").textContent), "concentración editada");
$("std").click();
ok(Math.abs(valor() - 0.214) < 1e-9, "volver a estándar");
set("unidad", "U");
ok($("valor").textContent === "—", "unidad incompatible bloquea el cálculo");
// Cada fármaco a 10 ml/h y 70 kg, cifras calculadas a mano con la preparación estándar
const manual = { norepinefrina: ["0.19", "mcg/kg/min"], dopamina: ["3.81", "mcg/kg/min"], midazolam: ["0.214", "mg/kg/h"],
  dexmedetomidina: ["0.57", "mcg/kg/h"], fentanilo: ["1.43", "mcg/kg/h"], vasopresina: ["0.067", "U/min"], propofol: ["23.81", "mcg/kg/min"] };
for (const [id, [v, u]] of Object.entries(manual)) {
  elegir(id); set("velocidad", 10); set("peso", 70);
  ok($("valor").textContent === v && $("unidad").textContent === u, `${id} 10 ml/h 70 kg = ${v} ${u}`);
}
elegir("propofol");
ok(/Preparación estándar sin diluir/.test($("conc").textContent), "redacción de la preparación sin diluir");
elegir("norepinefrina");
ok(/Preparación estándar en solución glucosada/.test($("conc").textContent), "redacción de la preparación diluida");
// --- Mejoras visuales ---
elegir("dopamina"); set("peso", 70); set("velocidad", 10);
ok(!$("rango").hidden && $("rango").dataset.pos === "dentro", "dopamina 3.81 dentro del rango");
set("velocidad", 200);
ok($("rango").dataset.pos === "arriba" && /Por arriba/.test($("rangoTxt").textContent), "dopamina alta fuera del rango");
const dv = w.document.querySelector('.desliz[data-par="velocidad"]');
ok(Number(dv.max) >= 200, "deslizador se amplía a la velocidad escrita");
dv.value = "10"; dv.dispatchEvent(new w.Event("input", { bubbles: true }));
ok(f.elements.velocidad.value === "10" && Math.abs(valor() - 3.81) < 1e-9, "deslizador cambia la velocidad");
// modo inverso
const m = f.querySelector('input[name="modo"][value="velocidad"]'); m.checked = true; m.dispatchEvent(new w.Event("change", { bubbles: true }));
ok($("velL").hidden && !$("dosisL").hidden, "modo velocidad muestra dosis deseada");
ok(/dosis/.test($("falta").textContent), "pide la dosis deseada");
set("dosisDeseada", 5);
ok($("unidad").textContent === "ml/h" && Math.abs(valor() - 13.1) < 1e-9, "DA 5 mcg/kg/min, 70 kg = 13.1 ml/h");
elegir("vasopresina"); set("dosisDeseada", 0.03);
ok(Math.abs(valor() - 4.5) < 1e-9, "VP 0.03 U/min = 4.50 ml/h");
elegir("norepinefrina"); set("dosisDeseada", 0.1);
ok(!$("rango").hidden && $("rango").querySelector(".riel").hidden, "norepinefrina sin barra de rango");
// Revisión final de las mejoras
elegir("vasopresina"); set("dosisDeseada", 0.09);
ok(/Por arriba del rango de referencia en choque séptico \(0\.01–0\.07 U\/min\)/.test($("rangoTxt").textContent), `vasopresina: rango con su indicación (${$("rangoTxt").textContent})`);
elegir("dopamina"); set("dosisDeseada", 5);
ok(/\(2–50 mcg\/kg\/min\)/.test($("rangoTxt").textContent), "cifras del rango como en la fuente");
ok(/en un paciente de 70[.,]0 kg/.test($("abs").textContent), "redacción del modo inverso");
set("volumen", 500); $("std").click();
ok(f.elements.dosisDeseada.value === "5" && Math.abs(valor() - 13.1) < 1e-9, "el botón de la preparación estándar no borra la dosis deseada");
for (const id of ["midazolam", "dexmedetomidina", "vasopresina", "dopamina", "norepinefrina"]) {
  elegir(id);
  const dd = w.document.querySelector('.desliz[data-par="dosisDeseada"]');
  ok(/^(0\.0*)?1$/.test(dd.step), `${id}: paso redondo del deslizador (${dd.step})`);
  ok(!/\d{6,}/.test(dd.max), `${id}: tope sin decimales de coma flotante (${dd.max})`);
}
const md = f.querySelector('input[name="modo"][value="dosis"]'); md.checked = true; md.dispatchEvent(new w.Event("change", { bubbles: true }));
ok(!$("velL").hidden, "vuelve al modo dosis");
// --- Rediseño tipo bomba ---
{
  const md2 = f.querySelector('input[name="modo"][value="dosis"]'); md2.checked = true; md2.dispatchEvent(new w.Event("change", { bubbles: true }));
  elegir("fentanilo");
  ok(w.document.querySelector(".bomba").dataset.clase === "opioide" && $("etNombre").textContent === "Fentanilo", "etiqueta con familia del fármaco");
  ok(/10 mcg\/ml/.test($("etConc").textContent), "etiqueta muestra la concentración");
  ok(/1,?000 mcg en 100 ml/.test($("prepResumen").textContent), "resumen de la preparación");
  set("peso", 70); set("velocidad", 5);
  w.document.querySelector('[data-tecla="1"]').click();
  ok(f.elements.velocidad.value === "5.1", "tecla + sube 0.1 ml/h");
  w.document.querySelector('[data-tecla="-10"]').click();
  ok(f.elements.velocidad.value === "4.1", "tecla −− baja 1 ml/h");
  for (let i = 0; i < 10; i++) w.document.querySelector('[data-tecla="-10"]').click();
  ok(f.elements.velocidad.value === "0.0" || Number(f.elements.velocidad.value) === 0, "las teclas no bajan de 0");
  ok($("gota").style.animationPlayState === "paused", "gotero detenido sin velocidad");
  set("velocidad", 8);
  ok($("gota").style.animationPlayState === "running", "gotero corre con velocidad");
  const mv = f.querySelector('input[name="modo"][value="velocidad"]'); mv.checked = true; mv.dispatchEvent(new w.Event("change", { bubbles: true }));
  w.document.querySelector('[data-tecla="10"]').click();
  ok(Number(f.elements.dosisDeseada.value) > 0, "teclas ajustan la dosis en modo inverso");
  elegir("dexmedetomidina");
  ok(w.document.querySelector(".bomba").dataset.clase === "otro", "dexmedetomidina sin color de familia");
}
ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(readFileSync(join(web, "app.js"), "utf8")), "sin almacenamiento");
console.log(fallas ? `FALLAS: ${fallas}` : "OK: interfaz");
process.exit(fallas ? 1 : 0);
