// Pruebas del motor de InfuCalc con valores calculados a mano.
import * as C from "../calc.js";
let fallas = 0;
const cerca = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const ok = (c, m) => { if (!c) { fallas++; console.log("FALLA:", m); } };
const F = Object.fromEntries(C.FARMACOS.map((f) => [f.id, f]));
const conc = (f) => C.concentracionPorMl(f.prep.cantidad, f.prep.unidad, f.prep.volumen);

// Concentraciones de las preparaciones estándar
ok(cerca(conc(F.norepinefrina), 80), "NE 80 mcg/ml");
ok(cerca(conc(F.dopamina), 1600), "DA 1600 mcg/ml (ficha técnica: 400 mg en 250 ml)");
ok(cerca(conc(F.midazolam), 1500), "MDZ 1.5 mg/ml");
ok(cerca(conc(F.dexmedetomidina), 4), "DEX 4 mcg/ml");
ok(cerca(conc(F.fentanilo), 10), "FENT 10 mcg/ml");
ok(cerca(conc(F.vasopresina), 0.4), "VP 0.4 U/ml");
ok(cerca(conc(F.propofol), 10000), "PROP 10 mg/ml");

// Dosis: 70 kg, 10 ml/h
const d = (id, v, p) => C.dosis(F[id], conc(F[id]), v, p);
ok(cerca(d("norepinefrina", 10, 70).valor, 80 * 10 / 60 / 70), "NE mcg/kg/min");
ok(cerca(d("norepinefrina", 10, 70).absoluta, 80 * 10 / 60), "NE mcg/min");
ok(cerca(d("dopamina", 10, 70).valor, 1600 * 10 / 60 / 70), "DA");
ok(cerca(d("midazolam", 10, 70).valor, 1.5 * 10 / 70), "MDZ mg/kg/h");
ok(cerca(d("dexmedetomidina", 10, 70).valor, 4 * 10 / 70), "DEX mcg/kg/h");
ok(cerca(d("fentanilo", 10, 70).valor, 10 * 10 / 70), "FENT mcg/kg/h");
ok(cerca(d("vasopresina", 6, 0).valor, 0.04), "VP 6 ml/h = 0.04 U/min");
ok(cerca(d("propofol", 10, 70).valor, 10000 * 10 / 60 / 70), "PROP mcg/kg/min");
ok(!C.requierePeso(F.vasopresina) && C.requierePeso(F.norepinefrina), "peso solo cuando aplica");

// Donde la constante original sí era correcta, el resultado coincide con la app original (± redondeo de la constante)
const orig = { norepinefrina: 1.33, propofol: 166.6, vasopresina: 0.0066 };
ok(cerca(d("norepinefrina", 10, 70).valor, 10 * orig.norepinefrina / 70, 0.003), "NE ≈ original");
ok(cerca(d("propofol", 10, 70).valor, 10 * orig.propofol / 70, 0.001), "PROP ≈ original");
ok(cerca(d("vasopresina", 10, 0).valor, 10 * orig.vasopresina, 0.011), "VP ≈ original");

// Concentración editada: 4 mg en 250 ml de NE = 16 mcg/ml
ok(cerca(C.concentracionPorMl(4, "mg", 250), 16), "concentración editable");
ok(C.concentracionPorMl(4, "mg", 0) === 0, "volumen 0 no divide entre cero");

// Inverso: la velocidad calculada desde una dosis devuelve la misma dosis (todos los fármacos)
for (const f of C.FARMACOS) {
  const c = conc(f);
  for (const v of [0.5, 3, 10, 37.5]) {
    const dd = C.dosis(f, c, v, 70).valor;
    ok(cerca(C.velocidadDesdeDosis(f, c, dd, 70), v, 1e-9), `inverso ${f.id} ${v} ml/h`);
  }
}
ok(cerca(C.velocidadDesdeDosis(F.dopamina, 1600, 5, 70), 5 * 70 * 60 / 1600), "DA 5 mcg/kg/min, 70 kg = 13.125 ml/h");
ok(cerca(C.velocidadDesdeDosis(F.vasopresina, 0.4, 0.03, 0), 4.5), "VP 0.03 U/min = 4.5 ml/h");
ok(Number.isNaN(C.velocidadDesdeDosis(F.dopamina, 0, 5, 70)), "sin concentración no hay velocidad");
// Rangos de referencia
ok(C.posicionEnRango(F.dopamina, 3.81) === "dentro" && C.posicionEnRango(F.dopamina, 60) === "arriba" && C.posicionEnRango(F.dopamina, 1) === "debajo", "rango dopamina");
ok(C.posicionEnRango(F.norepinefrina, 0.1) === null, "norepinefrina sin rango");
ok(C.posicionEnRango(F.dexmedetomidina, 0.7) === "dentro" && C.posicionEnRango(F.dexmedetomidina, 0.71) === "arriba", "límite superior incluido");

console.log(fallas ? `FALLAS: ${fallas}` : "OK: motor");
process.exit(fallas ? 1 : 0);
