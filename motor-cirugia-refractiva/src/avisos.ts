import type { Aviso } from './tipos.ts';

/** Catálogo de avisos (texto clínico en español). */
export const AVISOS = {
  explorarFluoresceina: {
    codigo: 'EXPLORAR_FLUORESCEINA',
    texto:
      'Antecedente desconocido: explorar con lámpara de hendidura y fluoresceína (tras la biometría). Anillo con un tramo interrumpido = LASIK (la interrupción es la bisagra); incisión corta en arco = SMILE; sin anillo y con aplanamiento central = PRK. Si hay dudas: OCT de segmento anterior.',
  },
  disecionInterfase: {
    codigo: 'DISECCION_INTERFASE',
    texto:
      'Riesgo de disección de la interfase: túnel a unos 300–350 µm (al menos el doble del grosor del colgajo o del cap). Si la cuchilla avanza por un plano «fácil» o aparece líquido en la interfase, detenerse y rehacer el túnel más profundo. Hidratación mínima, dirigida a los labios. Control a las 24 h.',
  },
  bordeLibre: {
    codigo: 'BORDE_LIBRE',
    texto:
      'Borde libre del colgajo: evitar tracción y torsión del labio del túnel y flujo hacia el corte lateral. Al terminar, revisar y alisar el borde; valorar lente de contacto terapéutica. Sin suturas que crucen el borde. Seguimiento al mes y a los 3 meses (crecimiento epitelial, estrías).',
  },
  bolsilloSmile: {
    codigo: 'BOLSILLO_SMILE',
    texto:
      'Zona de la incisión de acceso del SMILE: no cruzarla ni conectar con ella; no dirigir flujo hacia ella; comprobar al final que sigue cerrada. Seguimiento por crecimiento epitelial en el bolsillo.',
  },
  rojoColgajo: {
    codigo: 'RIESGO_ALTO_COLGAJO',
    texto:
      'Riesgo alto: incluso a −1,0 mm el túnel pasa por debajo del colgajo o del cap más de lo tolerable en esta zona. Valorar otro semimeridiano.',
  },
  zonaTransicionPRK: {
    codigo: 'ZONA_TRANSICION_PRK',
    texto: 'La entrada invade la zona de transición de la ablación (estroma más delgado, posible haze).',
  },
  hazePRK: {
    codigo: 'HAZE_PRK',
    texto:
      'Haze de grado ≥ 2 en este meridiano: incisión limbar o escleral (≤ 0 mm), para no construir el túnel en estroma cicatricial.',
  },
  anchoPosterior: {
    codigo: 'ANCHO_POSTERIOR',
    texto: 'Incisión de 2,4 mm o más: preferible a −0,5 mm o más posterior (menos SIA).',
  },
  corneaDebil: {
    codigo: 'CORNEA_DEBIL',
    texto:
      'Córnea débil (ablación profunda, córnea delgada o histéresis baja): se espera un SIA mayor y más oblicuo.',
  },
  siaLasik: {
    codigo: 'SIA_LASIK',
    texto:
      'LASIK previo: se espera un SIA mayor, con más encurvamiento y componente oblicuo (Karslioglu 2023). No usar el SIA medido en córneas vírgenes.',
  },
  siaSinDatos: {
    codigo: 'SIA_SIN_DATOS',
    texto: 'No hay datos publicados de SIA tras esta cirugía: se usa el SIA estándar con incertidumbre ampliada.',
  },
  tcaMedido: {
    codigo: 'TCA_MEDIDO',
    texto:
      'Córnea operada: calcular la tórica con el astigmatismo corneal total MEDIDO (cara posterior incluida); no usar regresiones derivadas de córneas vírgenes. Comprobar la regularidad topográfica.',
  },
  rkSutura: {
    codigo: 'RK_SUTURA',
    texto:
      'El túnel no cabe entre las incisiones radiales: colocar sutura estabilizadora previa (10-0 nailon) en las cicatrices radiales adyacentes (Meduri 2017).',
  },
  rkMapaDesconocido: {
    codigo: 'RK_MAPA_DESCONOCIDO',
    texto: 'Mapa de incisiones radiales desconocido: marcar las incisiones en el reloj. Mientras tanto se aplica el criterio de riesgo alto.',
  },
  rkAK: {
    codigo: 'RK_AK',
    texto: 'El hueco elegido cae dentro de una incisión arqueada (AK) ± 10°.',
  },
  rkMargen: {
    codigo: 'RK_MARGEN',
    texto: 'Margen lateral estrecho con las cicatrices radiales: valorar microincisión; si una cicatriz se abre, suturarla en lugar de hidratarla.',
  },
  rkSuperior: {
    codigo: 'RK_SUPERIOR',
    texto: 'Incisión superior en RK: mayor tasa de dehiscencia que la temporal (37,5 % frente a 20 %; Meduri 2017).',
  },
  rkGeneral: {
    codigo: 'RK_GENERAL',
    texto:
      'RK: tener preparada sutura 10-0; prueba de Seidel en el túnel y en cada cicatriz radial cercana; evitar torsión del túnel y fluctuaciones bruscas de presión. SIA impredecible; no añadir incisiones relajantes. Biometría: fluctuación diurna y deriva hipermetrópica.',
  },
  rkLongitudEscleral: {
    codigo: 'RK_LONGITUD_ESCLERAL',
    texto: 'Longitud del túnel escleral no configurada en el perfil: se usa la longitud estándar. Verificar.',
  },
} satisfies Record<string, Aviso>;

/** Une listas de avisos sin duplicar códigos. */
export function unirAvisos(...listas: Aviso[][]): Aviso[] {
  const vistos = new Set<string>();
  const out: Aviso[] = [];
  for (const l of listas) {
    for (const a of l) {
      if (!vistos.has(a.codigo)) {
        vistos.add(a.codigo);
        out.push(a);
      }
    }
  }
  return out;
}
