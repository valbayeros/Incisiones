import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Caso } from '../src/tipos.ts';
import { evaluar, factorPosicion, siaEfectivo, ejeCurvoSIA } from '../src/astigmatismo.ts';
import { PERFIL_POR_DEFECTO } from '../src/perfil.ts';
import { aVector, desdeVector, sumar } from '../src/geometria.ts';

const cerca = (a: number, b: number, tol = 0.02) =>
  assert.ok(Math.abs(a - b) <= tol, `esperado ${b}, obtenido ${a}`);

test('factor de posición: 3 mm de +1,0 a −1,0 → 0,5; 2,0 mm → 1,0; 2,2 mm → 0,9', () => {
  cerca(factorPosicion(-1, 1, 3.0), 0.5, 1e-9);
  cerca(factorPosicion(-1, 1, 2.0), 1.0, 1e-9);
  cerca(factorPosicion(-1, 1, 2.2), 0.9, 1e-9);
});

test('vector: incisión superior aplana 90° y reduce astigmatismo a favor de la regla', () => {
  assert.equal(ejeCurvoSIA(90), 0);
  const r = desdeVector(sumar(aVector(1, 90), aVector(0.4, ejeCurvoSIA(90))));
  cerca(r.magnitud, 0.6);
  cerca(r.ejeCurvo, 90);
  const t = desdeVector(sumar(aVector(1, 90), aVector(0.4, ejeCurvoSIA(180))));
  cerca(t.magnitud, 1.4);
});

const base: Omit<Caso, 'plan'> = {
  ojo: { ojo: 'OD', dh: 11.7 },
  astigmatismo: { magnitud: 1.0, ejeCurvo: 90 },
  cirugia: { tipo: 'lasik', diametroColgajo: 9, bisagra: 'superior' },
  perfil: PERFIL_POR_DEFECTO,
};

test('ejemplo LASIK sin tórica → superior (bisagra), amarillo, p +0,3, residual ≈ 0,31 D', () => {
  const res = evaluar({ ...base, plan: { toricaPrevista: false } });
  assert.equal(res.elegida.theta, 90);
  assert.equal(res.elegida.estado, 'amarillo');
  cerca(res.elegida.p, 0.3);
  cerca(res.elegida.residual.magnitud, 0.31);
  cerca(siaEfectivo(PERFIL_POR_DEFECTO, 0.3, 1.8), 0.69);
  assert.ok(!res.elegida.avisos.some((a) => a.codigo === 'BORDE_LIBRE'));
});

test('ejemplo LASIK con tórica → temporal verde y posterior; astigmatismo esperado ≈ 1,65 D en 90°', () => {
  const res = evaluar({ ...base, plan: { toricaPrevista: true } });
  assert.equal(res.elegida.theta, 180);
  assert.equal(res.elegida.estado, 'verde');
  cerca(res.elegida.p, -1.0);
  cerca(res.astigmatismoEsperado.magnitud, 1.65);
  cerca(res.astigmatismoEsperado.ejeCurvo, 90, 0.5);
});

test('sin cirugía previa: usa el rango habitual del cirujano', () => {
  const res = evaluar({ ...base, cirugia: { tipo: 'ninguna' }, plan: { toricaPrevista: true } });
  assert.equal(res.elegida.estado, 'verde');
  assert.ok(res.elegida.p >= 0.5 && res.elegida.p <= 1.0);
});

test('desconocida: aplica peor caso LASIK y recomienda fluoresceína', () => {
  const res = evaluar({ ...base, cirugia: { tipo: 'desconocida' }, plan: { toricaPrevista: true } });
  assert.ok(res.avisosGenerales.some((a) => a.codigo === 'EXPLORAR_FLUORESCEINA'));
  assert.ok(res.elegida.p <= 0.5);
});

test('RK: la incisión no se usa como correctora; prefiere temporal en bisectriz y p −1,0', () => {
  const res = evaluar({
    ...base,
    cirugia: { tipo: 'rk', incisiones: Array.from({ length: 8 }, (_, i) => 22.5 + 45 * i) },
    perfil: { ...PERFIL_POR_DEFECTO, longitudTunelEscleral: 2.0 },
    plan: { toricaPrevista: false },
  });
  assert.equal(res.elegida.theta, 180);
  assert.equal(res.elegida.p, -1);
  assert.equal(res.elegida.estado, 'verde');
});

test('paracentesis: se evalúan y se devuelven con su rango', () => {
  const res = evaluar({ ...base, plan: { toricaPrevista: true } });
  assert.equal(res.paracentesis.length, 2);
  for (const pc of res.paracentesis) assert.ok(['verde', 'amarillo', 'rojo'].includes(pc.mejorEstado));
});
