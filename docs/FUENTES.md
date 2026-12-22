# Fuentes y correcciones de InfuCalc

La app original multiplicaba la velocidad (ml/h) por una constante fija y siempre mostraba el resultado como mcg/kg/min. La versión web calcula la dosis desde la concentración de la preparación (cantidad ÷ volumen) y muestra cada fármaco en su unidad habitual. Así la unidad no puede quedar desfasada de la preparación.

Dosis = velocidad (ml/h) × concentración (mcg/ml o U/ml), convertida a la unidad del fármaco y dividida entre el peso cuando aplica.

## Errores encontrados en `streamlit_app.py`

| Fármaco | Problema | Efecto | Corrección en `docs/` |
|---|---|---|---|
| Dopamina | Constante 33.3, pero 400 mg en 250 ml = 1600 mcg/ml → 26.67 | Dosis mostrada 25 % mayor que la real | Calcula desde 1600 mcg/ml (ficha técnica: 400 mg en 250 ml = 1600 mcg/ml) |
| Midazolam | Constante 1.5 da mg/kg/h, pero se muestra como mcg/kg/min | Unidad equivocada | Muestra mg/kg/h |
| Dexmedetomidina | Constante 4.0 corresponde a 4 mcg/ml y da mcg/kg/h; la preparación dice 40 mcg en 100 ml (0.4 mcg/ml) y se muestra como mcg/kg/min | Preparación y unidad equivocadas | 400 mcg en 100 ml (4 mcg/ml, concentración de la ficha técnica) y mcg/kg/h |
| Dexmedetomidina | Carga "80–100 mcg/kg" y mantenimiento "0.8–1.2 mcg/kg/min" | Dosis de referencia muy por arriba de la ficha técnica | Carga 1 mcg/kg en 10 min; 0.2–0.7 mcg/kg/h |
| Fentanilo | Constante 10 da mcg/kg/h, pero se muestra como mcg/kg/min | Unidad equivocada (el número mostrado es 60 veces mayor en la unidad que dice) | Muestra mcg/kg/h |
| Fentanilo | Presentación "0.5 mg/10 ml (500 mcg/ml)" | 0.5 mg/10 ml son 50 mcg/ml | 50 mcg/ml |
| Vasopresina | El código compara con "Vasopresina", pero el nombre real es "Vasopressin / Vasopresina" | Siempre pide peso, divide entre el peso y muestra mcg/kg/min | No pide peso; muestra U/min |
| Vasopresina | Mantenimiento "0.1–0.07 UI/min" | Error de escritura | Choque séptico 0.01–0.07 U/min (ficha técnica) |
| Norepinefrina | Constante 1.33 (correcta: 80 mcg/ml ÷ 60 = 1.333) | Diferencia de 0.25 % por redondeo | Calcula exacto |
| Propofol | Constante 166.6 (correcta: 166.67) | Diferencia mínima por redondeo | Calcula exacto; dosis de referencia de sedación en UCI en lugar de inducción anestésica |

## Fuentes de las dosis de referencia

- Norepinefrina: Levophed, ficha técnica (Pfizer). Inicio 8–12 mcg/min, mantenimiento 2–4 mcg/min; diluir en solución con dextrosa.
- Dopamina: clorhidrato de dopamina, ficha técnica (Pfizer). Inicio 2–5 mcg/kg/min, aumentos de 5–10, máximo 50 mcg/kg/min; 400 mg en 250 ml = 1600 mcg/ml.
- Dexmedetomidina: Precedex, ficha técnica (FDA, 2026). Carga 1 mcg/kg en 10 min, 0.2–0.7 mcg/kg/h, diluir a 4 mcg/ml.
- Vasopresina: Vasostrict, ficha técnica (FDA, 2014). Choque séptico 0.01–0.07 U/min; poscardiotomía 0.03–0.1 U/min.
- Midazolam, fentanilo y propofol: Barr J et al. Clinical practice guidelines for the management of pain, agitation, and delirium in adult patients in the ICU. Crit Care Med, 2013 (tablas de opioides y de sedantes). Midazolam: carga 0.01–0.05 mg/kg, 0.02–0.1 mg/kg/h. Propofol: carga 5 mcg/kg/min durante 5 min solo si no hay riesgo de hipotensión, 5–50 mcg/kg/min. Fentanilo: bolos de 0.35–0.5 mcg/kg cada 0.5–1 h, infusión 0.7–10 mcg/kg/h; la tabla no da una dosis de carga, por eso se quitó la "carga 1–2 mcg/kg" que no tenía fuente. Cifras cotejadas con una reproducción de esas tablas, no con el artículo original: conviene confirmarlas en el PDF.

## Preparaciones estándar

- Dopamina 400 mg en 250 ml (1600 mcg/ml) y dexmedetomidina 400 mcg en 100 ml (4 mcg/ml): confirmadas por el autor como las de su hospital (20 de diciembre de 2026). La constante original de la dopamina (33.3) correspondía a 2000 mcg/ml.
- Si otro hospital usa otras concentraciones, el médico puede escribirlas en "Preparación".

## Por decidir

- La versión web quedó solo en español. La original tenía selector de idioma inglés/español.

## Rangos de referencia en la barra de resultado

La barra marca si la dosis cae dentro del rango de referencia. Los rangos salen de las mismas fuentes que el texto de cada fármaco:

| Fármaco | Rango dibujado | Fuente |
|---|---|---|
| Dopamina | 2–50 mcg/kg/min (inicio 2–5; máximo 50) | Ficha técnica (Pfizer) |
| Midazolam | 0.02–0.1 mg/kg/h | Barr J et al. Crit Care Med, 2013 |
| Dexmedetomidina | 0.2–0.7 mcg/kg/h | Precedex, ficha técnica (FDA, 2026) |
| Fentanilo | 0.7–10 mcg/kg/h | Barr J et al. Crit Care Med, 2013 |
| Vasopresina | 0.01–0.07 U/min (choque séptico) | Vasostrict, ficha técnica (FDA, 2014) |
| Propofol | 5–50 mcg/kg/min | Barr J et al. Crit Care Med, 2013 |
| Norepinefrina | Sin barra: la ficha técnica da la dosis en mcg/min y sin máximo | Levophed, ficha técnica (Pfizer) |

En la vasopresina el texto de la barra dice que el rango es el del choque séptico: en el choque poscardiotomía la misma ficha técnica da 0.03–0.1 U/min, así que una dosis de 0.08–0.1 U/min sale "por arriba" aunque sea correcta en esa indicación.

El modo "Velocidad desde la dosis" usa la misma fórmula al revés: velocidad (ml/h) = dosis convertida a mcg/h o U/h ÷ concentración.

## Colores de la etiqueta

El color de la franja y de la etiqueta del fármaco sigue las familias de la norma ISO 26825 de etiquetas para jeringas en anestesia, las mismas de la guía de etiquetado de jeringas en cuidados críticos de la Association of Anaesthetists of Great Britain and Ireland (revisión 2014, actualizada 2016): amarillo para inductores (propofol), naranja para benzodiacepinas (midazolam), azul para opioides (fentanilo) y violeta para vasopresores. La norma da colores por familia, no por fármaco: poner la norepinefrina, la dopamina y la vasopresina entre los vasopresores es decisión de la app (la guía da como ejemplos adrenalina, efedrina y fenilefrina). La dexmedetomidina (agonista α2) no entra en ninguna familia y se muestra en blanco, el color de «otros fármacos» en esa guía; no se usa gris porque el gris es la familia de los anestésicos locales. Los tonos en pantalla son aproximados; no sustituyen a la etiqueta física.

El gotero animado solo da una idea visual del ritmo (más velocidad, gotas más seguidas); no representa gotas por minuto reales.
