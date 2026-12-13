import type { DatosOjo, Ojo, PosicionNombrada, Rango } from './tipos.ts';

export const DH_POR_DEFECTO = 11.7;
export const DIFERENCIA_DH_DV = 1.1;

const rad = (g: number): number => (g * Math.PI) / 180;
const grad = (r: number): number => (r * 180) / Math.PI;

/** Normaliza un semimeridiano a [0, 360). */
export function norm360(theta: number): number {
  const t = theta % 360;
  return t < 0 ? t + 360 : t;
}

/** Normaliza un eje a [0, 180). */
export function norm180(eje: number): number {
  const e = eje % 180;
  return e < 0 ? e + 180 : e;
}

/** Distancia angular mínima entre dos semimeridianos (0–180°). */
export function distanciaAngular(a: number, b: number): number {
  const d = Math.abs(norm360(a) - norm360(b));
  return Math.min(d, 360 - d);
}

/** Completa diámetros corneales con valores por defecto. */
export function completarOjo(o: DatosOjo): Required<DatosOjo> {
  const dh = o.dh ?? DH_POR_DEFECTO;
  const dv = o.dv ?? dh - DIFERENCIA_DH_DV;
  return { ojo: o.ojo, dh, dv };
}

/** Radio corneal (hasta la arcada/limbo) en el semimeridiano θ, aproximación elíptica. */
export function radioCorneal(theta: number, dh: number, dv: number): number {
  const c = Math.cos(rad(theta));
  const s = Math.sin(rad(theta));
  return (dh * dv) / 2 / Math.sqrt((dv * c) ** 2 + (dh * s) ** 2);
}

/** Convierte una posición nombrada (o grados) a semimeridiano TABO según el ojo. */
export function aGrados(pos: PosicionNombrada | number, ojo: Ojo): number {
  if (typeof pos === 'number') return norm360(pos);
  switch (pos) {
    case 'superior':
      return 90;
    case 'inferior':
      return 270;
    case 'nasal':
      return ojo === 'OD' ? 0 : 180;
    case 'temporal':
      return ojo === 'OD' ? 180 : 0;
  }
}

/** Devuelve un rango válido o null si max < min (con tolerancia numérica). */
export function rango(min: number, max: number): Rango | null {
  const EPS = 1e-9;
  if (max < min - EPS) return null;
  return { min, max: Math.max(min, max) };
}

/** Redondeo a centésimas para salida estable. */
export function r2(x: number): number {
  return Math.round(x * 100) / 100;
}

// ─────────────── Vectores de astigmatismo (doble ángulo) ───────────────

export interface Vector2 {
  x: number;
  y: number;
}

/** Cilindro (magnitud, eje del meridiano más curvo) → vector en doble ángulo. */
export function aVector(magnitud: number, ejeCurvo: number): Vector2 {
  return { x: magnitud * Math.cos(rad(2 * ejeCurvo)), y: magnitud * Math.sin(rad(2 * ejeCurvo)) };
}

/** Vector en doble ángulo → cilindro (magnitud, eje del meridiano más curvo). */
export function desdeVector(v: Vector2): { magnitud: number; ejeCurvo: number } {
  const magnitud = Math.hypot(v.x, v.y);
  const eje = magnitud < 1e-12 ? 0 : norm180(grad(Math.atan2(v.y, v.x)) / 2);
  return { magnitud, ejeCurvo: eje };
}

export function sumar(a: Vector2, b: Vector2): Vector2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

/** Formato de salida con coma decimal. */
export function fmt(x: number, decimales = 2): string {
  return x.toFixed(decimales).replace('.', ',');
}
