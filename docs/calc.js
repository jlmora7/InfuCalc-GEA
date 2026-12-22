// Motor de cálculo de InfuCalc (versión web). Funciones puras, sin DOM.
// La dosis sale de la concentración real de la preparación, no de una constante fija,
// para que las unidades siempre coincidan. Fuentes: ver docs/FUENTES.md.

// cantidad en mg, mcg o U; volumen en ml.
export function concentracionPorMl(cantidad, unidad, volumen) {
  if (!(volumen > 0)) return 0;
  const enMcg = unidad === "mg" ? cantidad * 1000 : cantidad; // mcg o U se quedan igual
  return enMcg / volumen; // mcg/ml o U/ml
}

// velocidad en ml/h. Devuelve la dosis en la unidad del fármaco y la dosis absoluta.
export function dosis(farmaco, conc, velocidad, peso) {
  const porHora = velocidad * conc; // mcg/h o U/h
  switch (farmaco.unidadDosis) {
    case "mcg/kg/min": return { valor: porHora / 60 / peso, absoluta: porHora / 60, unidadAbs: "mcg/min" };
    case "mcg/kg/h": return { valor: porHora / peso, absoluta: porHora, unidadAbs: "mcg/h" };
    case "mg/kg/h": return { valor: porHora / 1000 / peso, absoluta: porHora / 1000, unidadAbs: "mg/h" };
    case "U/min": return { valor: porHora / 60, absoluta: porHora, unidadAbs: "U/h" };
    default: throw new Error("unidad desconocida");
  }
}

// Inverso: velocidad (ml/h) necesaria para una dosis en la unidad del fármaco.
export function velocidadDesdeDosis(farmaco, conc, valor, peso) {
  if (!(conc > 0)) return NaN;
  let porHora; // mcg/h o U/h
  switch (farmaco.unidadDosis) {
    case "mcg/kg/min": porHora = valor * peso * 60; break;
    case "mcg/kg/h": porHora = valor * peso; break;
    case "mg/kg/h": porHora = valor * peso * 1000; break;
    case "U/min": porHora = valor * 60; break;
    default: throw new Error("unidad desconocida");
  }
  return porHora / conc;
}

// Dónde cae una dosis respecto al rango de referencia del fármaco.
export function posicionEnRango(farmaco, valor) {
  if (!farmaco.rango) return null;
  const [min, max] = farmaco.rango;
  return valor < min ? "debajo" : valor > max ? "arriba" : "dentro";
}

export const requierePeso = (farmaco) => farmaco.unidadDosis !== "U/min";

export const FARMACOS = [
  {
    id: "norepinefrina", rango: null, nombre: "Norepinefrina", unidadDosis: "mcg/kg/min",
    prep: { cantidad: 8, unidad: "mg", volumen: 100, diluyente: "en solución glucosada al 5 %" },
    presentacion: "4 mg/4 ml (1 mg/ml)",
    dosis: "Inicio 8–12 mcg/min; mantenimiento habitual 2–4 mcg/min, ajustado a la presión arterial meta. Diluir en solución con dextrosa; no se recomienda solo en solución salina.",
    fuente: "Levophed, ficha técnica (Pfizer)",
  },
  {
    id: "dopamina", rango: [2, 50], nombre: "Dopamina", unidadDosis: "mcg/kg/min",
    prep: { cantidad: 400, unidad: "mg", volumen: 250, diluyente: "en solución glucosada al 5 %" },
    presentacion: "200 mg/5 ml (40 mg/ml)",
    dosis: "Inicio 2–5 mcg/kg/min; ajustar en incrementos de 5–10 mcg/kg/min según la respuesta hemodinámica, sin exceder 50 mcg/kg/min.",
    fuente: "Clorhidrato de dopamina, ficha técnica (Pfizer)",
  },
  {
    id: "midazolam", rango: [0.02, 0.1], nombre: "Midazolam", unidadDosis: "mg/kg/h",
    prep: { cantidad: 300, unidad: "mg", volumen: 200, diluyente: "en solución salina al 0.9 %" },
    presentacion: "15 mg/3 ml (5 mg/ml)",
    dosis: "Carga 0.01–0.05 mg/kg; mantenimiento 0.02–0.1 mg/kg/h. Su metabolito activo se acumula en falla renal.",
    fuente: "Barr J et al. Crit Care Med, 2013 (guía PAD)",
  },
  {
    id: "dexmedetomidina", rango: [0.2, 0.7], nombre: "Dexmedetomidina", unidadDosis: "mcg/kg/h",
    prep: { cantidad: 400, unidad: "mcg", volumen: 100, diluyente: "en solución salina al 0.9 %" },
    presentacion: "200 mcg/2 ml (100 mcg/ml)",
    dosis: "Carga 1 mcg/kg en 10 min (puede omitirse al cambiar desde otro sedante); mantenimiento 0.2–0.7 mcg/kg/h. Concentración recomendada 4 mcg/ml.",
    fuente: "Precedex, ficha técnica (FDA, 2026)",
  },
  {
    id: "fentanilo", rango: [0.7, 10], nombre: "Fentanilo", unidadDosis: "mcg/kg/h",
    prep: { cantidad: 1000, unidad: "mcg", volumen: 100, diluyente: "en solución salina al 0.9 %" },
    presentacion: "0.5 mg/10 ml (50 mcg/ml)",
    dosis: "Bolos de 0.35–0.5 mcg/kg cada 0.5–1 h; infusión 0.7–10 mcg/kg/h.",
    fuente: "Barr J et al. Crit Care Med, 2013 (guía PAD)",
  },
  {
    id: "vasopresina", rango: [0.01, 0.07], rangoNota: "choque séptico", nombre: "Vasopresina", unidadDosis: "U/min",
    prep: { cantidad: 40, unidad: "U", volumen: 100, diluyente: "en solución glucosada al 5 %" },
    presentacion: "20 U/ml",
    dosis: "Choque séptico: inicio 0.01 U/min, máximo 0.07 U/min. Choque poscardiotomía: 0.03–0.1 U/min. No depende del peso.",
    fuente: "Vasostrict, ficha técnica (FDA, 2014)",
  },
  {
    id: "propofol", rango: [5, 50], nombre: "Propofol", unidadDosis: "mcg/kg/min",
    prep: { cantidad: 1000, unidad: "mg", volumen: 100, diluyente: "sin diluir (10 mg/ml)" },
    presentacion: "1 g/100 ml (10 mg/ml)",
    dosis: "Sedación en UCI: inicio 5 mcg/kg/min; mantenimiento 5–50 mcg/kg/min.",
    fuente: "Barr J et al. Crit Care Med, 2013 (guía PAD)",
  },
];
