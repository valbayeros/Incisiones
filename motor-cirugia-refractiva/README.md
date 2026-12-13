# App Incisiones — motor de posición de la incisión principal de faco

> **Implementación de referencia, todavía no conectada a la app publicada** (`index.html` ejecuta el motor Python empaquetado). Ver [INTEGRACION.md](INTEGRACION.md).

Motor en TypeScript, sin dependencias en tiempo de ejecución, que calcula **dónde** (semimeridiano θ) y **a qué distancia de la arcada vascular** (p) colocar la incisión principal de facoemulsificación en córneas sin cirugía previa o con LASIK, PRK/LASEK, SMILE o queratotomía radial (RK).

## Convenciones

- **p**: posición radial de la entrada externa, medida desde la arcada vascular. **Negativo = escleral**, positivo = corneal.
- **θ**: semimeridiano de la incisión, de 0 a 360° (posición, no eje), en notación TABO. Ojo derecho: nasal 0° y temporal 180°. Ojo izquierdo: al revés.
- **Eje del astigmatismo**: meridiano más curvo, de 0 a 180°.
- Distancias en mm; potencias en D. La salida para el usuario usa **coma decimal** (`fmt()`).

## Arquitectura (contrato)

```
evaluar(caso)
 ├─ genera θ candidatos (arcos accesibles del perfil)
 ├─ para cada θ → módulo de cirugía previa (LASIK | PRK | SMILE | RK | ninguna | desconocida→LASIK)
 │     devuelve: θ ajustado, rangos de p por estado (verde/amarillo/rojo), avisos, m_SIA, u_SIA,
 │               ¿incisión correctora?, penalización extra
 ├─ para cada p dentro de los rangos → SIA_ef = SIA_ref · (A/A_ref) · f_pos(p, A) · m_SIA
 │     residual = TCA ⊕ SIA (doble ángulo) ; incertidumbre U = u_SIA · SIA_ef
 │     puntuación (sin tórica) = residual + λ·U + penalización
 │     puntuación (con tórica, o RK) = λ·U + penalización + ergonomía
 └─ devuelve: opción elegida, 3 alternativas, astigmatismo esperado (para el calculador de tórica),
              paracentesis evaluadas y avisos
```

| Archivo | Contenido |
|---|---|
| `src/tipos.ts` | Contrato: datos de entrada, consulta, respuesta y resultado |
| `src/geometria.ts` | Radio corneal elíptico, ángulos, vectores de doble ángulo, formato con coma |
| `src/modulos/*.ts` | Módulos de LASIK, PRK, SMILE y RK, y el despachador |
| `src/astigmatismo.ts` | Modelo del SIA y selección de θ y p |
| `src/perfil.ts` | Perfil de cirujano por defecto |
| `src/avisos.ts` | Catálogo de avisos clínicos |

## Uso

```bash
npm install          # solo TypeScript y tipos de Node (desarrollo)
npm test             # 24 pruebas: casos de validación de cada módulo y del módulo de astigmatismo
npm run typecheck
npm run demo
```

```ts
import { evaluar, PERFIL_POR_DEFECTO } from './src/index.ts';

const r = evaluar({
  ojo: { ojo: 'OD', dh: 11.7 },
  astigmatismo: { magnitud: 1.0, ejeCurvo: 90 },          // TCA medido
  cirugia: { tipo: 'lasik', diametroColgajo: 9, bisagra: 'superior' },
  plan: { toricaPrevista: false },
  perfil: PERFIL_POR_DEFECTO,
});
```

## Parámetros configurables

Todos los umbrales están en objetos `PARAM_*` (`PARAM_LASIK`, `PARAM_PRK`, `PARAM_SMILE`, `PARAM_RK`, `UMBRALES_DEBIL`) y en el perfil del cirujano. **Salvo donde se cita un estudio, son opinión razonada** y deben recalibrarse con los datos del registro.

| Parámetro | Valor | Origen |
|---|---|---|
| f_pos: SIA a la mitad de +1,0 a −1,0 con ≥ 3 mm | 0,5 | Olsen 1997 (ensayo aleatorizado) |
| f_pos sin efecto con 2,0 mm | — | Hayashi 2010 (ensayo aleatorizado) |
| m_SIA LASIK | 1,8 | Karslioglu 2023 (retrospectivo, no significativo) |
| RK: incisión superior frente a temporal; sutura estabilizadora | — | Meduri 2017 |
| Biomecánica: PRK/SMILE mejor conservadas que LASIK | — | Guo 2019 (metanálisis) |
| Umbrales del semáforo, zonas, criterios de córnea débil, λ, penalizaciones, u_SIA | — | Opinión razonada |

## Pendiente

- Combinaciones de cirugías (por ejemplo, LASIK sobre RK o PRK sobre colgajo).
- Otros antecedentes: queratoplastia, anillos intraestromales, ectasia, AK aislada.
- Registro para recalibrar (p, θ, estado, SIA vectorial por el método de Alpins, complicaciones).
