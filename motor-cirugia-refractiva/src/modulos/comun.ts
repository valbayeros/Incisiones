import type { Aviso, DatosBiomecanicos, Estado, Rango, RespuestaModulo } from '../tipos.ts';
import { rango } from '../geometria.ts';

export const P_MIN = -1.0;
export const EPS = 1e-9;

export function avisosVacios(): Record<Estado, Aviso[]> {
  return { verde: [], amarillo: [], rojo: [] };
}

/**
 * Construye los rangos por estado a partir de los límites anteriores verde y amarillo.
 * - verde:    [−1,0 ; pVerde]           si pVerde ≥ −1,0
 * - amarillo: [máx(pVerde, −1,0) ; pAmarillo] si pAmarillo supera ese inicio
 * - rojo:     [−1,0 ; −1,0]             solo si no hay verde ni amarillo
 */
export function rangosPorLimites(pVerde: number, pAmarillo: number): Record<Estado, Rango | null> {
  const verde = pVerde >= P_MIN - EPS ? rango(P_MIN, pVerde) : null;
  const inicioAmarillo = Math.max(pVerde, P_MIN);
  const amarillo = pAmarillo > inicioAmarillo + EPS ? rango(inicioAmarillo, pAmarillo) : null;
  const rojo = !verde && !amarillo ? { min: P_MIN, max: P_MIN } : null;
  return { verde, amarillo, rojo };
}

/** Criterio de córnea débil (PRK y SMILE). Umbrales: opinión razonada configurable. */
export const UMBRALES_DEBIL = {
  miopia: 6,
  ablacionUm: 100,
  puntoMasDelgadoUm: 450,
  histeresis: 8,
};

export function esCorneaDebil(d: DatosBiomecanicos): boolean {
  const u = UMBRALES_DEBIL;
  return (
    (d.miopiaCorregida ?? 0) > u.miopia ||
    (d.ablacionUm ?? 0) > u.ablacionUm ||
    (d.puntoMasDelgadoUm !== undefined && d.puntoMasDelgadoUm < u.puntoMasDelgadoUm) ||
    (d.histeresis !== undefined && d.histeresis < u.histeresis)
  );
}

export function respuestaBase(theta: number): RespuestaModulo {
  return {
    thetaAjustado: theta,
    rangos: { verde: null, amarillo: null, rojo: null },
    avisosPorEstado: avisosVacios(),
    avisosGenerales: [],
    mSIA: 1,
    uSIA: 0.3,
    incisionCorrectora: true,
    penalizacionExtra: 0,
    detalle: {},
  };
}
