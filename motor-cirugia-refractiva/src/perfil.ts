import type { PerfilCirujano } from './tipos.ts';

/** Perfil de cirujano por defecto (todos los valores son configurables). */
export const PERFIL_POR_DEFECTO: PerfilCirujano = {
  ancho: 2.2,
  longitudTunel: 2.0,
  longitudParacentesis: 1.0,
  anchoParacentesis: 1.0,
  paracentesisRelativas: [90, -90],
  siaRef: 0.4,
  anchoRef: 2.2,
  pRef: 1.0,
  rangoSinCirugia: { min: 0.5, max: 1.0 },
  arcosAccesibles: [
    { centro: 'temporal', semiamplitud: 60 },
    { centro: 'superior', semiamplitud: 45 },
  ],
  pasoAngular: 15,
  pasoRadial: 0.05,
  lambda: 0.5,
  penalizacion: { verde: 0, amarillo: 0.25, rojo: 1.0 },
  pesoErgonomico: 0.2,
};
