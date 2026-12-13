import type {
  Caso,
  Consulta,
  Estado,
  ModuloCirugia,
  Opcion,
  PerfilCirujano,
  Rango,
  Resultado,
  ResultadoParacentesis,
} from './tipos.ts';
import {
  aGrados,
  aVector,
  completarOjo,
  desdeVector,
  distanciaAngular,
  norm180,
  norm360,
  r2,
  sumar,
} from './geometria.ts';
import { unirAvisos } from './avisos.ts';
import { seleccionarModulo } from './modulos/index.ts';

const ESTADOS: Estado[] = ['verde', 'amarillo', 'rojo'];

// ───────────────────────── Modelo del SIA ─────────────────────────

/** Peso del efecto de la posición según el ancho: 0 con 2,0 mm (Hayashi 2010), 1 con ≥ 3,0 mm (Olsen 1997). */
export function pesoAncho(ancho: number): number {
  return Math.min(1, Math.max(0, (ancho - 2.0) / 1.0));
}

/** Corrección por posición radial: con ≥ 3 mm, pasar de +1,0 a −1,0 reduce el SIA a la mitad. */
export function factorPosicion(p: number, pRef: number, ancho: number): number {
  return 1 - 0.5 * pesoAncho(ancho) * ((pRef - p) / 2);
}

/** SIA efectivo = SIA_ref × (A / A_ref) × f_pos × m_SIA. */
export function siaEfectivo(perfil: PerfilCirujano, p: number, mSIA: number): number {
  const fA = perfil.ancho / perfil.anchoRef;
  return perfil.siaRef * fA * factorPosicion(p, perfil.pRef, perfil.ancho) * mSIA;
}

/** La incisión en θ aplana el meridiano θ: cilindro con eje curvo en θ + 90 (mód 180). */
export function ejeCurvoSIA(theta: number): number {
  return norm180(norm180(theta) + 90);
}

// ───────────────────────── Candidatos ─────────────────────────

export function generarCandidatos(perfil: PerfilCirujano, ojo: Caso['ojo']['ojo']): number[] {
  const set = new Set<number>();
  for (const arco of perfil.arcosAccesibles) {
    const centro = aGrados(arco.centro, ojo);
    for (let d = -arco.semiamplitud; d <= arco.semiamplitud + 1e-9; d += perfil.pasoAngular) {
      set.add(r2(norm360(centro + d)));
    }
  }
  return [...set].sort((a, b) => a - b);
}

function muestrear(r: Rango, paso: number): number[] {
  const out: number[] = [];
  for (let p = r.min; p < r.max - 1e-9; p += paso) out.push(r2(p));
  out.push(r2(r.max));
  return [...new Set(out)];
}

// ───────────────────────── Evaluación ─────────────────────────

export function evaluar(caso: Caso): Resultado {
  const { perfil, plan } = caso;
  const ojo = completarOjo(caso.ojo);
  const modulo: ModuloCirugia = seleccionarModulo(caso.cirugia, perfil);
  const tca = aVector(caso.astigmatismo.magnitud, caso.astigmatismo.ejeCurvo);
  const temporal = aGrados('temporal', ojo.ojo);

  const opciones: Opcion[] = [];
  for (const theta of generarCandidatos(perfil, ojo.ojo)) {
    const consulta: Consulta = {
      theta,
      ancho: perfil.ancho,
      longitudTunel: perfil.longitudTunel,
      ojo,
      esParacentesis: false,
    };
    const resp = modulo(consulta);
    const th = resp.thetaAjustado;
    const ergonomia = (perfil.pesoErgonomico * distanciaAngular(th, temporal)) / 180;

    for (const estado of ESTADOS) {
      const rg = resp.rangos[estado];
      if (!rg) continue;
      for (const p of muestrear(rg, perfil.pasoRadial)) {
        const sia = siaEfectivo(perfil, p, resp.mSIA);
        const u = resp.uSIA * sia;
        const residual = desdeVector(sumar(tca, aVector(sia, ejeCurvoSIA(th))));
        const pen = perfil.penalizacion[estado] + resp.penalizacionExtra;
        const usaResidual = !plan.toricaPrevista && resp.incisionCorrectora;
        const puntuacion = usaResidual
          ? residual.magnitud + perfil.lambda * u + pen
          : perfil.lambda * u + pen + ergonomia;
        opciones.push({
          theta: r2(th),
          p,
          estado,
          siaEfectivo: sia,
          residual,
          incertidumbre: u,
          puntuacion,
          avisos: unirAvisos(resp.avisosGenerales, resp.avisosPorEstado[estado]),
          detalle: resp.detalle,
        });
      }
    }
  }

  if (opciones.length === 0) throw new Error('No hay posiciones candidatas: revisar arcos accesibles del perfil.');

  // Orden estable: puntuación, luego estado (verde primero), luego p más posterior.
  const ordenEstado: Record<Estado, number> = { verde: 0, amarillo: 1, rojo: 2 };
  opciones.sort(
    (a, b) =>
      a.puntuacion - b.puntuacion || ordenEstado[a.estado] - ordenEstado[b.estado] || a.p - b.p || a.theta - b.theta,
  );

  const elegida = opciones[0];
  const vistos = new Set<number>([elegida.theta]);
  const alternativas: Opcion[] = [];
  for (const o of opciones) {
    if (alternativas.length >= 3) break;
    if (!vistos.has(o.theta)) {
      vistos.add(o.theta);
      alternativas.push(o);
    }
  }

  const paracentesis = evaluarParacentesis(modulo, perfil, ojo, elegida.theta);
  const respElegida = modulo({
    theta: elegida.theta,
    ancho: perfil.ancho,
    longitudTunel: perfil.longitudTunel,
    ojo,
    esParacentesis: false,
  });

  return {
    elegida,
    alternativas,
    astigmatismoEsperado: { ...elegida.residual, incertidumbre: elegida.incertidumbre },
    paracentesis,
    avisosGenerales: respElegida.avisosGenerales,
  };
}

function evaluarParacentesis(
  modulo: ModuloCirugia,
  perfil: PerfilCirujano,
  ojo: Consulta['ojo'],
  thetaPrincipal: number,
): ResultadoParacentesis[] {
  return perfil.paracentesisRelativas.map((rel) => {
    const resp = modulo({
      theta: norm360(thetaPrincipal + rel),
      ancho: perfil.anchoParacentesis,
      longitudTunel: perfil.longitudParacentesis,
      ojo,
      esParacentesis: true,
    });
    const mejorEstado = ESTADOS.find((e) => resp.rangos[e] !== null) ?? 'rojo';
    const rg = resp.rangos[mejorEstado] ?? { min: -1, max: -1 };
    // Paracentesis: lo más cerca posible del limbo (0) dentro del mejor rango.
    const pRecomendada = r2(Math.min(rg.max, Math.max(rg.min, 0)));
    return {
      theta: r2(resp.thetaAjustado),
      rangos: resp.rangos,
      mejorEstado,
      pRecomendada,
      avisos: resp.avisosPorEstado[mejorEstado],
    };
  });
}
