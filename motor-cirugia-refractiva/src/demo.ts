import type { Caso, Resultado } from './tipos.ts';
import { evaluar } from './astigmatismo.ts';
import { PERFIL_POR_DEFECTO } from './perfil.ts';
import { fmt } from './geometria.ts';

function imprimir(titulo: string, res: Resultado): void {
  const e = res.elegida;
  console.log(`\n═══ ${titulo} ═══`);
  console.log(
    `Elegida: θ ${fmt(e.theta, 0)}° · p ${fmt(e.p)} mm · ${e.estado.toUpperCase()} · SIA ${fmt(e.siaEfectivo)} D`,
  );
  console.log(
    `Astigmatismo esperado: ${fmt(res.astigmatismoEsperado.magnitud)} D en ${fmt(res.astigmatismoEsperado.ejeCurvo, 0)}° ± ${fmt(res.astigmatismoEsperado.incertidumbre)} D`,
  );
  console.log('Alternativas:');
  for (const a of res.alternativas) {
    console.log(`  θ ${fmt(a.theta, 0)}° · p ${fmt(a.p)} · ${a.estado} · residual ${fmt(a.residual.magnitud)} D · puntuación ${fmt(a.puntuacion)}`);
  }
  console.log('Paracentesis:');
  for (const pc of res.paracentesis) console.log(`  θ ${fmt(pc.theta, 0)}° · p ${fmt(pc.pRecomendada)} · ${pc.mejorEstado}`);
  console.log('Avisos:');
  for (const a of e.avisos) console.log(`  • ${a.texto}`);
}

const base: Omit<Caso, 'plan' | 'cirugia'> = {
  ojo: { ojo: 'OD', dh: 11.7 },
  astigmatismo: { magnitud: 1.0, ejeCurvo: 90 },
  perfil: PERFIL_POR_DEFECTO,
};

imprimir(
  'LASIK (colgajo 9,0, bisagra superior), sin tórica',
  evaluar({ ...base, cirugia: { tipo: 'lasik', diametroColgajo: 9, bisagra: 'superior' }, plan: { toricaPrevista: false } }),
);
imprimir(
  'LASIK (colgajo 9,0, bisagra superior), con tórica',
  evaluar({ ...base, cirugia: { tipo: 'lasik', diametroColgajo: 9, bisagra: 'superior' }, plan: { toricaPrevista: true } }),
);
imprimir(
  'RK de 8 incisiones, túnel escleral 2,5 mm',
  evaluar({
    ...base,
    cirugia: { tipo: 'rk', incisiones: Array.from({ length: 8 }, (_, i) => 22.5 + 45 * i) },
    perfil: { ...PERFIL_POR_DEFECTO, longitudTunelEscleral: 2.5 },
    plan: { toricaPrevista: false },
  }),
);
