import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Consulta, RespuestaModulo } from '../src/tipos.ts';
import { crearModuloLasik } from '../src/modulos/lasik.ts';
import { crearModuloPrk } from '../src/modulos/prk.ts';
import { crearModuloSmile } from '../src/modulos/smile.ts';
import { crearModuloRk, huecoQueContiene } from '../src/modulos/rk.ts';
import { completarOjo, radioCorneal } from '../src/geometria.ts';

const cerca = (a: number, b: number, tol = 0.01) =>
  assert.ok(Math.abs(a - b) <= tol, `esperado ${b}, obtenido ${a}`);

function consulta(theta: number, ojo: 'OD' | 'OI', dh: number, ancho = 2.2, L = 2.0): Consulta {
  return { theta, ancho, longitudTunel: L, ojo: completarOjo({ ojo, dh }), esParacentesis: false };
}

function maxRango(r: RespuestaModulo, e: 'verde' | 'amarillo' | 'rojo'): number | null {
  return r.rangos[e]?.max ?? null;
}

test('geometría: radio corneal elíptico', () => {
  cerca(radioCorneal(0, 11.7, 10.6), 5.85);
  cerca(radioCorneal(90, 11.7, 10.6), 5.3);
  cerca(radioCorneal(45, 11.7, 10.6), 5.56, 0.02);
});

test('LASIK caso 1: OD temporal, colgajo y bisagra desconocidos → verde hasta −0,85; amarillo hasta −0,35', () => {
  const r = crearModuloLasik({ tipo: 'lasik' })(consulta(180, 'OD', 11.8));
  assert.equal(r.detalle.zona, 'borde_libre');
  cerca(maxRango(r, 'verde')!, -0.85);
  cerca(maxRango(r, 'amarillo')!, -0.35);
  assert.equal(r.rangos.rojo, null);
  assert.ok(r.avisosPorEstado.amarillo.some((a) => a.codigo === 'BORDE_LIBRE'));
});

test('LASIK caso 2: OI superior, colgajo 9,0, bisagra superior → zona bisagra, amarillo de −1,0 a +0,3', () => {
  const r = crearModuloLasik({ tipo: 'lasik', diametroColgajo: 9, bisagra: 'superior' })(consulta(90, 'OI', 11.7));
  assert.equal(r.detalle.zona, 'bisagra');
  assert.equal(r.rangos.verde, null);
  cerca(r.rangos.amarillo!.min, -1.0);
  cerca(r.rangos.amarillo!.max, 0.3);
  assert.ok(!r.avisosPorEstado.amarillo.some((a) => a.codigo === 'BORDE_LIBRE'));
});

test('LASIK caso 3: OD superior, bisagra nasal → borde libre, amarillo de −1,0 a −0,7', () => {
  const r = crearModuloLasik({ tipo: 'lasik', diametroColgajo: 9, bisagra: 'nasal' })(consulta(90, 'OD', 11.7));
  assert.equal(r.detalle.zona, 'borde_libre');
  assert.equal(r.rangos.verde, null);
  cerca(r.rangos.amarillo!.max, -0.7);
});

test('LASIK: ancho ≥ 2,4 mm limita a −0,5', () => {
  const r = crearModuloLasik({ tipo: 'lasik', diametroColgajo: 8.5 })(consulta(180, 'OD', 11.7, 2.75));
  assert.ok(maxRango(r, 'verde')! <= -0.5 + 1e-9);
});

test('PRK: córnea normal → hasta +1,0; débil → hasta +0,5; haze → 0', () => {
  const normal = crearModuloPrk({ tipo: 'prk', miopiaCorregida: 3, puntoMasDelgadoUm: 490 })(consulta(180, 'OD', 11.7));
  cerca(maxRango(normal, 'verde')!, 1.0);
  const debil = crearModuloPrk({ tipo: 'prk', miopiaCorregida: 8, puntoMasDelgadoUm: 430 })(consulta(180, 'OD', 11.7));
  cerca(maxRango(debil, 'verde')!, 0.5);
  assert.equal(debil.mSIA, 1.4);
  const haze = crearModuloPrk({ tipo: 'prk', miopiaCorregida: 5, puntoMasDelgadoUm: 480, hazeGrado2: [90] })(
    consulta(90, 'OD', 11.7, 2.75),
  );
  // Haze → límite 0; ancho ≥ 2,4 → verde hasta −0,5; amarillo de −0,5 a 0.
  cerca(maxRango(haze, 'verde')!, -0.5);
  cerca(maxRango(haze, 'amarillo')!, 0);
});

test('PRK caso C: superior con zona de ablación 9,0 → verde hasta +0,55; amarillo hasta +1,0', () => {
  const r = crearModuloPrk({ tipo: 'prk', miopiaCorregida: 4, puntoMasDelgadoUm: 480 })(consulta(90, 'OD', 11.7));
  cerca(maxRango(r, 'verde')!, 0.55);
  cerca(maxRango(r, 'amarillo')!, 1.0);
});

test('SMILE caso 1: temporal, incisión superior → verde hasta −0,15; amarillo hasta +1,0', () => {
  const r = crearModuloSmile({ tipo: 'smile', diametroCap: 8, incisionAcceso: 90, miopiaCorregida: 4 })(
    consulta(180, 'OD', 11.7),
  );
  assert.equal(r.detalle.zona, 'resto');
  cerca(maxRango(r, 'verde')!, -0.15);
  cerca(maxRango(r, 'amarillo')!, 1.0);
});

test('SMILE caso 3: superior en zona de incisión → verde hasta −0,7; amarillo hasta −0,2', () => {
  const r = crearModuloSmile({ tipo: 'smile', diametroCap: 8, incisionAcceso: 90 })(consulta(90, 'OD', 11.7));
  assert.equal(r.detalle.zona, 'zona_incision');
  cerca(maxRango(r, 'verde')!, -0.7);
  cerca(maxRango(r, 'amarillo')!, -0.2);
});

test('SMILE caso 4: cap e incisión desconocidos → verde hasta −0,15; amarillo hasta +0,35', () => {
  const r = crearModuloSmile({ tipo: 'smile' })(consulta(180, 'OD', 11.7));
  cerca(maxRango(r, 'verde')!, -0.15);
  cerca(maxRango(r, 'amarillo')!, 0.35);
});

const ochoRK = Array.from({ length: 8 }, (_, i) => 22.5 + 45 * i);
const doceRK = Array.from({ length: 12 }, (_, i) => 15 + 30 * i);
const dieciseisRK = Array.from({ length: 16 }, (_, i) => 11.25 + 22.5 * i);

test('RK: hueco y bisectriz', () => {
  const h = huecoQueContiene(175, ochoRK);
  cerca(h.amplitud, 45);
  cerca(h.bisectriz, 180);
});

test('RK 8 incisiones, L 2,0 → margen 0,75, verde, p fija −1,0', () => {
  const r = crearModuloRk({ tipo: 'rk', incisiones: ochoRK }, 2.0)(consulta(170, 'OD', 11.7));
  cerca(r.thetaAjustado, 180);
  cerca(r.detalle.margen as number, 0.75);
  assert.deepEqual(r.rangos.verde, { min: -1, max: -1 });
  assert.equal(r.incisionCorrectora, false);
});

test('RK 8 incisiones, túnel escleral 3,0 → amarillo', () => {
  const r = crearModuloRk({ tipo: 'rk', incisiones: ochoRK }, 3.0)(consulta(180, 'OD', 11.7));
  cerca(r.detalle.margen as number, 0.37);
  assert.ok(r.rangos.amarillo);
});

test('RK 12 incisiones: 2,2 mm → rojo; 1,8 mm → amarillo', () => {
  const rojo = crearModuloRk({ tipo: 'rk', incisiones: doceRK }, 2.0)(consulta(180, 'OD', 11.7, 2.2));
  assert.ok(rojo.rangos.rojo);
  assert.ok(rojo.avisosPorEstado.rojo.some((a) => a.codigo === 'RK_SUTURA'));
  const am = crearModuloRk({ tipo: 'rk', incisiones: doceRK }, 2.0)(consulta(180, 'OD', 11.7, 1.8));
  assert.ok(am.rangos.amarillo);
});

test('RK 16 incisiones → rojo con sutura estabilizadora', () => {
  const r = crearModuloRk({ tipo: 'rk', incisiones: dieciseisRK }, 2.0)(consulta(180, 'OD', 11.7));
  assert.ok(r.rangos.rojo);
});

test('RK: mapa desconocido → rojo; superior penalizado; AK excluye el hueco', () => {
  const desc = crearModuloRk({ tipo: 'rk' })(consulta(180, 'OD', 11.7));
  assert.ok(desc.rangos.rojo);
  const sup = crearModuloRk({ tipo: 'rk', incisiones: ochoRK }, 2.0)(consulta(90, 'OD', 11.7));
  assert.equal(sup.penalizacionExtra, 0.5);
  const ak = crearModuloRk({ tipo: 'rk', incisiones: ochoRK, ak: [{ desde: 170, hasta: 190 }] }, 2.0)(
    consulta(180, 'OD', 11.7),
  );
  assert.ok(ak.rangos.rojo);
});

test('RK: paracentesis limbares (p = 0) con comprobación angular', () => {
  const c = { ...consulta(270, 'OD', 11.7, 1.0, 1.0), esParacentesis: true };
  const r = crearModuloRk({ tipo: 'rk', incisiones: ochoRK }, 2.5)(c);
  assert.deepEqual(r.rangos.verde, { min: 0, max: 0 });
});
