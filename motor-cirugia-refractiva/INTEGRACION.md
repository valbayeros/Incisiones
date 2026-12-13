# Integración en el motor Python de la app (`incision.py`)

Esta carpeta es una **implementación de referencia en TypeScript**, con pruebas, de los módulos de cirugía corneal previa (LASIK, PRK/LASEK, SMILE y RK) y del contrato con el módulo de astigmatismo. **No está conectada a `index.html`.** La app publicada ejecuta en el navegador, con Pyodide, el motor Python empaquetado (`documentos/programacion/incision.py`, catálogo `documentos/catalogos/programacion.json`, clave «incision»), cuyo código fuente no está en este repositorio.

## Qué coincide

- **Convención radial idéntica:** `distancia_limbo_mm` del motor (< 0 escleral, 0 en el limbo o la arcada, > 0 córnea clara) es la `p` de esta implementación.
- **Mismas convenciones angulares:** TABO; posición de la incisión de 0 a 360°; meridiano curvo de 0 a 180°; OD temporal 180°, OI temporal 0°.
- **Mismo modelo vectorial:** la incisión en g aplana g, es decir, suma un vector con meridiano curvo en g + 90° en doble ángulo.

## Propuesta de integración

1. **Catálogo:** sustituir el condicionante único `lvc_previa` (hoy solo un aviso amarillo) por un campo «Cirugía refractiva corneal previa» con estas opciones: No / LASIK / PRK-LASEK / SMILE / RK / Desconocida. Junto al campo, la nota de exploración con fluoresceína. Campos condicionales:
   - LASIK: diámetro del colgajo y bisagra.
   - SMILE: diámetro del cap e incisión de acceso.
   - RK: mapa de incisiones en un reloj.
2. **Motor:** cada módulo devuelve, por semimeridiano, los rangos de `distancia_limbo_mm` por estado (verde, amarillo, rojo), los avisos, `m_SIA`, `u_SIA` y si la incisión puede usarse como correctora. El motor elige la posición y la distancia **dentro** de esos rangos. Encaja como una generalización de las reglas 13 (distancia al limbo) y 18 (condicionantes con `evitar` y `solo_cornea_clara`).
3. **Pruebas:** portar los 25 casos de `test/` como pruebas del motor Python.

## Decisiones pendientes del Dr. (conflictos con el motor actual)

| Tema | Motor actual | Esta implementación | Qué decidir |
|---|---|---|---|
| Astigmatismo corneal total | Abulafia-Koch sobre la K anterior, como **única fuente** (sin medida de la cara posterior) | Exige el TCA **medido** en córneas operadas, porque Abulafia-Koch se derivó en córneas vírgenes | ¿Bloquear, avisar o permitir con una incertidumbre mayor cuando no hay medida de la cara posterior? |
| Escalones de anchura | 2,2 → 2,4 → 2,8 → con incisión opuesta (OCCI), por invasividad | Ancho del perfil, con la regla «≥ 2,4 mm → posterior» | ¿Mantener los escalones y aplicar los rangos a cada escalón? ¿Permitir OCCI con LASIK o RK? |
| SIA según la distancia | Regla 13 b: interpolación entre −1 y +1 mm (el limbo en el punto medio, un supuesto) | `f_pos` según el ancho (Olsen 1997; Hayashi 2010) × `m_SIA` | Unificar el modelo |
| RK frente a condicionantes de glaucoma o ampolla | `solo_cornea_clara` | Incisión principal escleral fija a −1,0 | Regla de prioridad cuando coinciden |
| Distancia habitual | 2,2 mm → +0,25; 2,4 mm → +0,75; 2,8 mm → +1,0 | En LASIK, límite anterior de +0,5 (si no, de −1,0 a −0,5) | Confirmar que los rangos del módulo prevalecen sobre la distancia habitual |

Los umbrales marcados como opinión razonada en `README.md` deben recalibrarse con el módulo de aprendizaje existente (`aprendizaje_incisiones.py`), añadiendo el tipo de cirugía previa como grupo.
