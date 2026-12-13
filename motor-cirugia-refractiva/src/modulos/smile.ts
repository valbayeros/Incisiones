import type { CirugiaPrevia, ModuloCirugia } from '../tipos.ts';
import { aGrados, distanciaAngular, radioCorneal } from '../geometria.ts';
import { AVISOS } from '../avisos.ts';
import { esCorneaDebil, rangosPorLimites, respuestaBase } from './comun.ts';

type DatosSmile = Extract<CirugiaPrevia, { tipo: 'smile' }>;

/** Parámetros del módulo SMILE (opinión razonada configurable). */
export const PARAM_SMILE = {
  diametroCapDefecto: 8.0,
  semiarcoIncision: 40,
  umbral: { zona_incision: 0.5, resto: 1.5 },
  margenEntrada: 0.5,
  limiteNormal: 1.0,
  limiteDebil: 0.5,
  anchoPosterior: 2.4,
  pAnchoPosterior: -0.5,
  normal: { mSIA: 1.0, uSIA: 0.5 },
  debil: { mSIA: 1.4, uSIA: 0.8 },
};

export type ZonaSmile = 'zona_incision' | 'resto';

/**
 * Módulo SMILE: cap con borde intacto salvo en la incisión de acceso.
 *   p_verde    = Rc − Rcap − L
 *   p_amarillo = mín(p_verde + U[zona] ; Rc − Rcap − 0,5 ; límite biomecánico)
 */
export function crearModuloSmile(datos: DatosSmile): ModuloCirugia {
  const P = PARAM_SMILE;
  const debil = esCorneaDebil(datos);
  const rcap = (datos.diametroCap ?? P.diametroCapDefecto) / 2;
  const limite = debil ? P.limiteDebil : P.limiteNormal;

  return (c) => {
    const incision = datos.incisionAcceso === undefined ? null : aGrados(datos.incisionAcceso, c.ojo.ojo);
    const zona: ZonaSmile =
      incision === null || distanciaAngular(c.theta, incision) <= P.semiarcoIncision ? 'zona_incision' : 'resto';
    const rc = radioCorneal(c.theta, c.ojo.dh, c.ojo.dv);

    let pVerde = Math.min(rc - rcap - c.longitudTunel, limite);
    let pAmarillo = Math.min(pVerde + P.umbral[zona], rc - rcap - P.margenEntrada, limite);
    const anchoGrande = c.ancho >= P.anchoPosterior;
    if (anchoGrande) {
      pVerde = Math.min(pVerde, P.pAnchoPosterior);
      pAmarillo = Math.min(pAmarillo, P.pAnchoPosterior);
    }

    const r = respuestaBase(c.theta);
    r.rangos = rangosPorLimites(pVerde, pAmarillo);
    const avZona = zona === 'zona_incision' ? [AVISOS.bolsilloSmile] : [];
    r.avisosPorEstado.amarillo = [AVISOS.disecionInterfase, ...avZona];
    r.avisosPorEstado.rojo = [AVISOS.rojoColgajo, AVISOS.disecionInterfase, ...avZona];
    r.avisosGenerales = [AVISOS.siaSinDatos, AVISOS.tcaMedido];
    if (debil) r.avisosGenerales.unshift(AVISOS.corneaDebil);
    if (anchoGrande) r.avisosGenerales.push(AVISOS.anchoPosterior);
    const sia = debil ? P.debil : P.normal;
    r.mSIA = sia.mSIA;
    r.uSIA = sia.uSIA;
    r.detalle = { modulo: 'SMILE', zona, corneaDebil: debil, radioCorneal: rc, radioCap: rcap, pVerde, pAmarillo };
    return r;
  };
}
