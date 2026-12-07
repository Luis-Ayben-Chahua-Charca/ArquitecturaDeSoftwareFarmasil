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
