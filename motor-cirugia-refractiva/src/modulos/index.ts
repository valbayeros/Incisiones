import type { CirugiaPrevia, ModuloCirugia, PerfilCirujano } from '../tipos.ts';
import { rango } from '../geometria.ts';
import { crearModuloLasik } from './lasik.ts';
import { crearModuloPrk } from './prk.ts';
import { crearModuloSmile } from './smile.ts';
import { crearModuloRk } from './rk.ts';
import { respuestaBase } from './comun.ts';

/** Módulo para córneas sin cirugía previa: rango habitual del cirujano, SIA estándar. */
export function crearModuloSinCirugia(perfil: PerfilCirujano): ModuloCirugia {
  return (c) => {
    const r = respuestaBase(c.theta);
    r.rangos = { verde: rango(perfil.rangoSinCirugia.min, perfil.rangoSinCirugia.max), amarillo: null, rojo: null };
    r.detalle = { modulo: 'sin cirugía' };
    return r;
  };
}

/** Selecciona el módulo según el antecedente (despachador del contrato). */
export function seleccionarModulo(cirugia: CirugiaPrevia, perfil: PerfilCirujano): ModuloCirugia {
  switch (cirugia.tipo) {
    case 'ninguna':
      return crearModuloSinCirugia(perfil);
    case 'lasik':
      return crearModuloLasik(cirugia);
    case 'desconocida':
      // Peor caso: LASIK con colgajo de 9,5 mm y bisagra desconocida (todo borde libre).
      return crearModuloLasik({ tipo: 'lasik' }, true);
    case 'prk':
      return crearModuloPrk(cirugia);
    case 'smile':
      return crearModuloSmile(cirugia);
    case 'rk':
      return crearModuloRk(cirugia, perfil.longitudTunelEscleral);
  }
}
