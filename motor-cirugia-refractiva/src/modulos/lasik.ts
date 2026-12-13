import type { CirugiaPrevia, ModuloCirugia } from '../tipos.ts';
import { aGrados, distanciaAngular, radioCorneal } from '../geometria.ts';
import { AVISOS } from '../avisos.ts';
import { rangosPorLimites, respuestaBase } from './comun.ts';

type DatosLasik = Extract<CirugiaPrevia, { tipo: 'lasik' }>;

/** Parámetros del módulo LASIK (opinión razonada configurable). */
export const PARAM_LASIK = {
  diametroColgajoDefecto: 9.5,
  semiarcoBisagra: 30,
  limiteTransicion: 45,
  umbral: { bisagra: 1.5, transicion: 1.0, borde_libre: 0.5 },
  margenEntradaBorde: 0.5,
  limiteAnterior: 0.5,
  anchoPosterior: 2.4,
  pAnchoPosterior: -0.5,
  mSIA: 1.8,
  uSIA: 1.0,
};

export type ZonaLasik = 'bisagra' | 'transicion' | 'borde_libre';

export function zonaLasik(theta: number, bisagraGrados: number | null): ZonaLasik {
  if (bisagraGrados === null) return 'borde_libre';
  const d = distanciaAngular(theta, bisagraGrados);
  if (d <= PARAM_LASIK.semiarcoBisagra) return 'bisagra';
  if (d <= PARAM_LASIK.limiteTransicion) return 'transicion';
  return 'borde_libre';
}

/**
 * Módulo LASIK: el túnel no debe pasar por debajo del colgajo más de lo tolerable según la zona
 * (bisagra: solo disección de la interfase; borde libre: disección + arrugamiento del borde).
 *   p_verde    = Rc − Rf − L
 *   p_amarillo = mín(p_verde + U[zona] ; Rc − Rf − 0,5 ; +0,5)
 *   Ancho ≥ 2,4 mm: ambos límites ≤ −0,5.
 */
export function crearModuloLasik(datos: DatosLasik, desconocida = false): ModuloCirugia {
  const P = PARAM_LASIK;
  const diametro = datos.diametroColgajo ?? P.diametroColgajoDefecto;
  const rf = diametro / 2;

  return (c) => {
    const bisagra = datos.bisagra === undefined ? null : aGrados(datos.bisagra, c.ojo.ojo);
    const rc = radioCorneal(c.theta, c.ojo.dh, c.ojo.dv);
    const zona = zonaLasik(c.theta, bisagra);
    const u = P.umbral[zona];

    let pVerde = Math.min(rc - rf - c.longitudTunel, P.limiteAnterior);
    let pAmarillo = Math.min(pVerde + u, rc - rf - P.margenEntradaBorde, P.limiteAnterior);
    const anchoGrande = c.ancho >= P.anchoPosterior;
    if (anchoGrande) {
      pVerde = Math.min(pVerde, P.pAnchoPosterior);
      pAmarillo = Math.min(pAmarillo, P.pAnchoPosterior);
    }

    const r = respuestaBase(c.theta);
    r.rangos = rangosPorLimites(pVerde, pAmarillo);
    const avisoZona = zona === 'bisagra' ? [] : [AVISOS.bordeLibre];
    r.avisosPorEstado.amarillo = [AVISOS.disecionInterfase, ...avisoZona];
    r.avisosPorEstado.rojo = [AVISOS.rojoColgajo, AVISOS.disecionInterfase, ...avisoZona];
    r.avisosGenerales = [AVISOS.siaLasik, AVISOS.tcaMedido];
    if (anchoGrande) r.avisosGenerales.push(AVISOS.anchoPosterior);
    if (desconocida) r.avisosGenerales.unshift(AVISOS.explorarFluoresceina);
    r.mSIA = P.mSIA;
    r.uSIA = P.uSIA;
    r.detalle = {
      modulo: desconocida ? 'desconocida→LASIK' : 'LASIK',
      zona,
      radioCorneal: rc,
      radioColgajo: rf,
      bisagra,
      pVerde,
      pAmarillo,
    };
    return r;
  };
}
