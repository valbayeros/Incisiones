/**
 * Contrato entre módulos — App Incisiones.
 *
 * Convenciones (en todo el código):
 *  - Distancias en mm; ángulos en grados; potencias en dioptrías (D).
 *  - p = posición radial de la entrada externa de la incisión, medida desde la
 *    arcada vascular límbica: NEGATIVO = escleral (posterior), POSITIVO = corneal.
 *  - θ (theta) = SEMIMERIDIANO de la incisión, 0–360° (posición, no eje), notación TABO:
 *    0° = derecha del observador, 90° = superior, 180° = izquierda, 270° = inferior.
 *    Ojo derecho: nasal 0°, temporal 180°. Ojo izquierdo: nasal 180°, temporal 0°.
 *  - Eje de astigmatismo = meridiano MÁS CURVO, 0–180°.
 */

export type Ojo = 'OD' | 'OI';
export type Estado = 'verde' | 'amarillo' | 'rojo';
export type PosicionNombrada = 'superior' | 'nasal' | 'temporal' | 'inferior';

export interface Rango {
  min: number;
  max: number;
}

export interface Aviso {
  codigo: string;
  texto: string;
}

// ───────────────────────── Datos de entrada ─────────────────────────

export interface DatosOjo {
  ojo: Ojo;
  /** Diámetro corneal horizontal (blanco a blanco). Por defecto 11,7 mm. */
  dh?: number;
  /** Diámetro corneal vertical. Por defecto dh − 1,1 mm. */
  dv?: number;
}

/** Astigmatismo corneal TOTAL medido (incluye la cara posterior medida). */
export interface AstigmatismoCorneal {
  magnitud: number;
  /** Meridiano más curvo, 0–180°. */
  ejeCurvo: number;
}

export interface DatosBiomecanicos {
  /** Miopía corregida (valor absoluto, D). */
  miopiaCorregida?: number;
  /** Profundidad de ablación o grosor del lentículo (µm). */
  ablacionUm?: number;
  /** Punto más delgado en tomografía (µm). */
  puntoMasDelgadoUm?: number;
  /** Histéresis corneal (ORA, mmHg). */
  histeresis?: number;
}

export type CirugiaPrevia =
  | { tipo: 'ninguna' }
  | {
      tipo: 'lasik';
      /** Diámetro del colgajo (mm). Por defecto 9,5. */
      diametroColgajo?: number;
      /** Posición de la bisagra. Ausente = desconocida (todo el borde se trata como libre). */
      bisagra?: PosicionNombrada | number;
    }
  | ({
      tipo: 'prk';
      /** Diámetro total de ablación: zona óptica + transición (mm). Por defecto 9,0. */
      diametroAblacion?: number;
      /** Semimeridianos con haze de grado ≥ 2 (se aplica ± 30°). */
      hazeGrado2?: number[];
    } & DatosBiomecanicos)
  | ({
      tipo: 'smile';
      /** Diámetro del cap (mm). Por defecto 8,0. */
      diametroCap?: number;
      /** Posición de la incisión de acceso. Ausente = desconocida. */
      incisionAcceso?: PosicionNombrada | number;
    } & DatosBiomecanicos)
  | {
      tipo: 'rk';
      /** Semimeridianos (0–360°) de cada incisión radial. Ausente o vacío = mapa desconocido. */
      incisiones?: number[];
      /** Incisiones arqueadas/transversas (AK), como arco [desde, hasta] en sentido antihorario. */
      ak?: { desde: number; hasta: number }[];
    }
  | { tipo: 'desconocida' };

export interface ArcoAccesible {
  centro: PosicionNombrada | number;
  /** Semiamplitud del arco (°). */
  semiamplitud: number;
}

export interface PerfilCirujano {
  /** Ancho de la incisión principal (mm). */
  ancho: number;
  /** Longitud del túnel principal (mm). En RK se usa longitudTunelEscleral si existe. */
  longitudTunel: number;
  /** Longitud del túnel escleral (RK). Si falta, se usa longitudTunel con aviso. */
  longitudTunelEscleral?: number;
  /** Longitud del trayecto de las paracentesis (mm). */
  longitudParacentesis: number;
  /** Ancho de las paracentesis (mm). */
  anchoParacentesis: number;
  /** Posición de las paracentesis respecto a la principal (°), p. ej. [90, -90]. */
  paracentesisRelativas: number[];
  /** SIA del cirujano (magnitud, D), medido con anchoRef y pRef. */
  siaRef: number;
  anchoRef: number;
  pRef: number;
  /** Rango de posición habitual en córneas sin cirugía previa. */
  rangoSinCirugia: Rango;
  arcosAccesibles: ArcoAccesible[];
  /** Paso angular para generar candidatos (°). */
  pasoAngular: number;
  /** Paso radial para explorar p dentro de los rangos (mm). */
  pasoRadial: number;
  /** Peso de la incertidumbre en la puntuación. */
  lambda: number;
  penalizacion: { verde: number; amarillo: number; rojo: number };
  /** Penalización ergonómica máxima (D) por alejarse 180° de la posición temporal. */
  pesoErgonomico: number;
}

export interface Plan {
  toricaPrevista: boolean;
}

export interface Caso {
  ojo: DatosOjo;
  astigmatismo: AstigmatismoCorneal;
  cirugia: CirugiaPrevia;
  plan: Plan;
  perfil: PerfilCirujano;
}

// ───────────────── Contrato: consulta y respuesta ─────────────────

/** Consulta del módulo de astigmatismo a un módulo de cirugía previa, para UN semimeridiano. */
export interface Consulta {
  theta: number;
  ancho: number;
  longitudTunel: number;
  ojo: Required<DatosOjo>;
  /** true si se evalúa una paracentesis (afecta solo a avisos). */
  esParacentesis: boolean;
}

/** Respuesta del módulo de cirugía previa para un semimeridiano. */
export interface RespuestaModulo {
  /** θ tras el ajuste del módulo (RK: bisectriz del hueco). */
  thetaAjustado: number;
  rangos: Record<Estado, Rango | null>;
  /** Avisos que se activan si la p elegida cae en ese estado. */
  avisosPorEstado: Record<Estado, Aviso[]>;
  /** Avisos que se muestran siempre para este caso. */
  avisosGenerales: Aviso[];
  /** Modificador de magnitud del SIA por cirugía previa. */
  mSIA: number;
  /** Factor de incertidumbre del SIA. */
  uSIA: number;
  /** ¿Se permite usar la incisión como herramienta correctora del astigmatismo? */
  incisionCorrectora: boolean;
  /** Penalización adicional (D) para este semimeridiano (p. ej., RK superior). */
  penalizacionExtra: number;
  /** Información de diagnóstico (zona, márgenes, etc.). */
  detalle: Record<string, number | string | boolean | null>;
}

export type ModuloCirugia = (consulta: Consulta) => RespuestaModulo;

// ───────────────────────── Salida ─────────────────────────

export interface Opcion {
  theta: number;
  p: number;
  estado: Estado;
  siaEfectivo: number;
  residual: AstigmatismoCorneal;
  incertidumbre: number;
  puntuacion: number;
  avisos: Aviso[];
  detalle: RespuestaModulo['detalle'];
}

export interface ResultadoParacentesis {
  theta: number;
  rangos: Record<Estado, Rango | null>;
  mejorEstado: Estado;
  pRecomendada: number;
  avisos: Aviso[];
}

export interface Resultado {
  elegida: Opcion;
  alternativas: Opcion[];
  /** Astigmatismo corneal esperado tras la incisión (para el calculador de tórica). */
  astigmatismoEsperado: AstigmatismoCorneal & { incertidumbre: number };
  paracentesis: ResultadoParacentesis[];
  avisosGenerales: Aviso[];
}
