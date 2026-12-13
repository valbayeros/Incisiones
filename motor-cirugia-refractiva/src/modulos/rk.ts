import type { CirugiaPrevia, ModuloCirugia } from '../tipos.ts';
import { distanciaAngular, norm360, radioCorneal } from '../geometria.ts';
import { AVISOS } from '../avisos.ts';
import { respuestaBase } from './comun.ts';

type DatosRk = Extract<CirugiaPrevia, { tipo: 'rk' }>;

/** Parámetros del módulo RK (opinión razonada configurable, salvo p fija = conducta del cirujano). */
export const PARAM_RK = {
  pFija: -1.0,
  /** Paracentesis: limbares (p = 0); la conducta escleral −1,0 se aplica a la incisión principal. */
  pParacentesis: 0,
  margenVerde: 0.5,
  margenAmarillo: 0.25,
  margenAK: 10,
  semiarcoSuperior: 45,
  penalizacionSuperior: 0.5,
  mSIA: 1.0,
  uSIA: 1.5,
};

export interface Hueco {
  desde: number;
  amplitud: number;
  bisectriz: number;
}

/** Hueco (entre dos incisiones consecutivas) que contiene el semimeridiano θ. */
export function huecoQueContiene(theta: number, incisiones: number[]): Hueco {
  const a = [...new Set(incisiones.map(norm360))].sort((x, y) => x - y);
  if (a.length === 1) return { desde: a[0], amplitud: 360, bisectriz: norm360(a[0] + 180) };
  const t = norm360(theta);
  for (let i = 0; i < a.length; i++) {
    const desde = a[i];
    const hasta = a[(i + 1) % a.length];
    const amplitud = norm360(hasta - desde) || 360;
    const offset = norm360(t - desde);
    if (offset > 0 && offset <= amplitud) {
      return { desde, amplitud, bisectriz: norm360(desde + amplitud / 2) };
    }
  }
  // θ coincide exactamente con una incisión: se toma el hueco que empieza en ella.
  const i = a.indexOf(t);
  const desde = a[i];
  const amplitud = norm360(a[(i + 1) % a.length] - desde) || 360;
  return { desde, amplitud, bisectriz: norm360(desde + amplitud / 2) };
}

function dentroDeArco(theta: number, desde: number, hasta: number, margen: number): boolean {
  const amplitud = norm360(hasta - desde);
  const offset = norm360(theta - (desde - margen));
  return offset <= amplitud + 2 * margen;
}

/**
 * Módulo RK: entrada escleral FIJA a −1,0 mm. Criterio angular:
 *   Ri = Rc + 1,0 − L ;  M = (2 · Ri · sen(g/2) − A) / 2
 *   verde M ≥ 0,5 ; amarillo M ≥ 0,25 ; rojo (sutura estabilizadora) en otro caso.
 * θ se ajusta a la bisectriz del hueco que lo contiene.
 */
export function crearModuloRk(datos: DatosRk, longitudEscleral?: number): ModuloCirugia {
  const P = PARAM_RK;
  const incisiones = datos.incisiones ?? [];

  return (c) => {
    const r = respuestaBase(c.theta);
    r.mSIA = P.mSIA;
    r.uSIA = P.uSIA;
    r.incisionCorrectora = false;
    r.avisosGenerales = [AVISOS.rkGeneral, AVISOS.tcaMedido];
    const pUsada = c.esParacentesis ? P.pParacentesis : P.pFija;
    const fijo = { min: pUsada, max: pUsada };

    if (incisiones.length === 0) {
      r.rangos = { verde: null, amarillo: null, rojo: fijo };
      r.avisosPorEstado.rojo = [AVISOS.rkMapaDesconocido, AVISOS.rkSutura];
      r.detalle = { modulo: 'RK', mapa: 'desconocido' };
      return r;
    }

    const L = c.esParacentesis ? c.longitudTunel : (longitudEscleral ?? c.longitudTunel);
    if (!c.esParacentesis && longitudEscleral === undefined) r.avisosGenerales.push(AVISOS.rkLongitudEscleral);

    const h = huecoQueContiene(c.theta, incisiones);
    r.thetaAjustado = h.bisectriz;
    const rc = radioCorneal(h.bisectriz, c.ojo.dh, c.ojo.dv);
    const ri = rc - pUsada - L;
    const cuerda = 2 * ri * Math.sin(((h.amplitud / 2) * Math.PI) / 180);
    const margen = (cuerda - c.ancho) / 2;
    const enAK = (datos.ak ?? []).some((arco) => dentroDeArco(h.bisectriz, arco.desde, arco.hasta, P.margenAK));

    let estado: 'verde' | 'amarillo' | 'rojo';
    if (enAK) estado = 'rojo';
    else if (margen >= P.margenVerde) estado = 'verde';
    else if (margen >= P.margenAmarillo) estado = 'amarillo';
    else estado = 'rojo';

    r.rangos = { verde: null, amarillo: null, rojo: null };
    r.rangos[estado] = fijo;
    r.avisosPorEstado.amarillo = [AVISOS.rkMargen];
    r.avisosPorEstado.rojo = enAK ? [AVISOS.rkAK, AVISOS.rkSutura] : [AVISOS.rkSutura];

    const superior = distanciaAngular(h.bisectriz, 90) <= P.semiarcoSuperior;
    if (superior && !c.esParacentesis) {
      r.penalizacionExtra = P.penalizacionSuperior;
      r.avisosGenerales.push(AVISOS.rkSuperior);
    }
    r.detalle = {
      modulo: 'RK',
      hueco: h.amplitud,
      bisectriz: h.bisectriz,
      radioInterno: ri,
      cuerda,
      margen,
      enAK,
      superior,
    };
    return r;
  };
}
