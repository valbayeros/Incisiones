import type { CirugiaPrevia, ModuloCirugia } from '../tipos.ts';
import { distanciaAngular, radioCorneal, rango } from '../geometria.ts';
import { AVISOS } from '../avisos.ts';
import { EPS, P_MIN, esCorneaDebil, respuestaBase } from './comun.ts';

type DatosPrk = Extract<CirugiaPrevia, { tipo: 'prk' }>;

/** Parámetros del módulo PRK (opinión razonada configurable). */
export const PARAM_PRK = {
  diametroAblacionDefecto: 9.0,
  margenZona: 0.25,
  limiteNormal: 1.0,
  limiteDebil: 0.5,
  semiarcoHaze: 30,
  anchoPosterior: 2.4,
  pAnchoPosterior: -0.5,
  normal: { mSIA: 1.0, uSIA: 0.5 },
  debil: { mSIA: 1.4, uSIA: 0.8 },
};

/**
 * Módulo PRK/LASEK: sin colgajo. Restricción biomecánica graduada.
 *  - Rango: [−1,0 ; +1,0] (normal) o [−1,0 ; +0,5] (córnea débil).
 *  - Haze ≥ 2 en el meridiano: límite anterior 0.
 *  - Lo que invade la zona de transición (p > (D − Dz)/2 − 0,25) pasa a amarillo.
 *  - Ancho ≥ 2,4 mm: lo que queda por delante de −0,5 pasa a amarillo (recomendación).
 */
export function crearModuloPrk(datos: DatosPrk): ModuloCirugia {
  const P = PARAM_PRK;
  const debil = esCorneaDebil(datos);
  const dz = datos.diametroAblacion ?? P.diametroAblacionDefecto;

  return (c) => {
    const rc = radioCorneal(c.theta, c.ojo.dh, c.ojo.dv);
    let limite = debil ? P.limiteDebil : P.limiteNormal;
    const conHaze = (datos.hazeGrado2 ?? []).some((h) => distanciaAngular(h, c.theta) <= P.semiarcoHaze);
    if (conHaze) limite = Math.min(limite, 0);

    const pZona = rc - dz / 2 - P.margenZona;
    const anchoGrande = c.ancho >= P.anchoPosterior;
    let limiteVerde = Math.min(limite, pZona);
    if (anchoGrande) limiteVerde = Math.min(limiteVerde, P.pAnchoPosterior);

    const verde = limiteVerde >= P_MIN - EPS ? rango(P_MIN, limiteVerde) : null;
    const inicioAm = Math.max(limiteVerde, P_MIN);
    const amarillo = limite > inicioAm + EPS ? rango(inicioAm, limite) : null;

    const r = respuestaBase(c.theta);
    r.rangos = { verde, amarillo, rojo: !verde && !amarillo ? { min: P_MIN, max: P_MIN } : null };
    const avAm = [];
    if (limiteVerde < limite && pZona < limite) avAm.push(AVISOS.zonaTransicionPRK);
    if (anchoGrande) avAm.push(AVISOS.anchoPosterior);
    r.avisosPorEstado.amarillo = avAm;
    r.avisosGenerales = [AVISOS.siaSinDatos, AVISOS.tcaMedido];
    if (conHaze) r.avisosGenerales.push(AVISOS.hazePRK);
    if (debil) r.avisosGenerales.unshift(AVISOS.corneaDebil);
    const sia = debil ? P.debil : P.normal;
    r.mSIA = sia.mSIA;
    r.uSIA = sia.uSIA;
    r.detalle = { modulo: 'PRK', corneaDebil: debil, radioCorneal: rc, pZona, haze: conHaze, limite };
    return r;
  };
}
