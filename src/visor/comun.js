import INDICE_TRAZA from '../trazabilidad.json';
// Utilidades compartidas por los visores.

export const EDICION =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('edit');

// ¿Se dibuja este elemento? Una capa apagada lo oculta siempre; "oculto" (decisión de la autora)
// lo quita de la versión publicada, pero en modo edición se sigue viendo atenuado.
export function esVisible(el, capas, edicion) {
  if (!el) return false;
  if (el.capa && !capas[el.capa]) return false;
  if (el.oculto && !edicion) return false;
  return true;
}

let lienzo;
export const FUENTE = '12px "Segoe UI", Arial, sans-serif';
export function anchoTexto(texto, fuente = FUENTE) {
  if (!lienzo) lienzo = document.createElement('canvas').getContext('2d');
  lienzo.font = fuente;
  return Math.max(0, ...String(texto ?? '').split('\n').map((l) => lienzo.measureText(l).width));
}

export const NOMBRE_TIPO_ARISTA = {
  dependencia: 'Dependencia',
  asociacion: 'Asociación',
  herencia: 'Herencia (generalización)',
  realizacion: 'Realización de interfaz',
  composicion: 'Composición',
  flujo: 'Flujo de control',
  transicion: 'Transición',
  enlace: 'Enlace',
  enlaceDiscontinuo: 'Enlace (uso o pertenencia)',
  fuerte: 'Acceso principal',
  nota: 'Enlace de nota',
};

export const NOMBRE_TIPO_NODO = {
  clase: 'Clase',
  grupo: 'Agrupación',
  nota: 'Nota',
  accion: 'Acción',
  decision: 'Decisión',
  union: 'Unión',
  inicio: 'Inicio',
  fin: 'Fin',
  barra: 'Bifurcación / unión paralela',
  estado: 'Estado',
  componente: 'Componente',
  artefacto: 'Artefacto',
  rectangulo: 'Elemento',
  interfaz: 'Interfaz proporcionada',
  actor: 'Actor',
  cilindro: 'Base de datos',
};

export function buscarElementoSecuencia(lista, id) {
  for (const el of lista || []) {
    if (el.id === id) return el;
    if (el.tipo === 'fragmento') {
      for (const op of el.operandos) {
        const r = buscarElementoSecuencia(op.elementos, id);
        if (r) return r;
      }
    }
  }
  return null;
}

// Aplica "cambio" al elemento con ese id dentro del árbol de la secuencia (devuelve una copia).
export function cambiarElementoSecuencia(lista, id, cambio) {
  return (lista || []).map((el) => {
    if (el.id === id) return { ...el, ...cambio };
    if (el.tipo === 'fragmento') {
      return { ...el, operandos: el.operandos.map((op) => ({ ...op, elementos: cambiarElementoSecuencia(op.elementos, id, cambio) })) };
    }
    return el;
  });
}

// Colores de los módulos, tomados de AG-N2 (capas de dependencia). Un elemento sin color propio hereda
// el de su módulo según su trazabilidad; si toca más de dos módulos es genérico y queda sin color.

export const PALETA_MODULOS = [
  { color: '#BFE6F8', nombre: 'Catálogo base', modulos: ['PRV', 'PAG'] },
  { color: '#F7E08A', nombre: 'Inventario físico y abastecimiento', modulos: ['INV', 'LOT', 'REA', 'COT'] },
  { color: '#F2B3BC', nombre: 'Control de la venta y vencimientos', modulos: ['RES', 'ALV'] },
  { color: '#C6E5AE', nombre: 'Operación sobre remesas', modulos: ['VEN', 'DEV'] },
  { color: '#CACAF8', nombre: 'Salidas derivadas de las ventas', modulos: ['DOC', 'REP'] },
  { color: '#FBCB9C', nombre: 'Aspecto transversal', modulos: ['USR'] },
];
export const GRIS = '#E6E6EA';
const EDU_MODULO = {
  'EDU-0001': 'VEN', 'EDU-0002': 'INV', 'EDU-0003': 'DOC', 'EDU-0004': 'ALV', 'EDU-0009': 'PAG', 'EDU-0010': 'REP', 'EDU-0011': 'DEV',
  'EDU-0012': 'RES', 'EDU-0013': 'USR', 'EDU-0014': 'PRV', 'EDU-0015': 'LOT', 'EDU-0016': 'REA', 'EDU-0017': 'COT',
};
const COLOR_DE_MODULO = Object.fromEntries(PALETA_MODULOS.flatMap((g) => g.modulos.map((m) => [m, g.color])));

export function modulosDe(el) {
  const s = [];
  for (const c of el?.traza || []) {
    const edu = c.startsWith('EDU') ? c : INDICE_TRAZA[c]?.edu;
    const m = EDU_MODULO[edu];
    if (m && !s.includes(m)) s.push(m);
  }
  return s;
}

export function colorDe(el) {
  if (el.color === 'ninguno') return undefined;
  if (el.color) return el.color;
  const m = modulosDe(el);
  return m.length && m.length <= 2 ? COLOR_DE_MODULO[m[0]] : undefined;
}
