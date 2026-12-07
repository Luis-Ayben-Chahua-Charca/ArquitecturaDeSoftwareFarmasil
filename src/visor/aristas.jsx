import { useState } from 'react';
import {
  BaseEdge, EdgeLabelRenderer, getBezierPath, getSmoothStepPath, getStraightPath, Position, useReactFlow,
} from '@xyflow/react';

const POS = { top: Position.Top, right: Position.Right, bottom: Position.Bottom, left: Position.Left };
const NORMAL = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };
const PUNTUALES = new Set(['decision', 'union', 'inicio', 'fin', 'interfaz']);
const TANGENTE = { top: [1, 0], bottom: [1, 0], left: [0, 1], right: [0, 1] };

// Rectángulo absoluto de un nodo de React Flow (suma las posiciones de sus padres).
function rectAbsoluto(nodo, mapa) {
  let x = nodo.position.x;
  let y = nodo.position.y;
  let p = nodo.parentId;
  while (p) {
    const padre = mapa.get(p);
    if (!padre) break;
    x += padre.position.x;
    y += padre.position.y;
    p = padre.parentId;
  }
  const w = nodo.measured?.width ?? nodo.width ?? 0;
  const h = nodo.measured?.height ?? nodo.height ?? 0;
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}

function ladosAutomaticos(a, b) {
  const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), 0);
  const gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h), 0);
  if (gapY >= gapX) return b.cy >= a.cy ? ['bottom', 'top'] : ['top', 'bottom'];
  return b.cx >= a.cx ? ['right', 'left'] : ['left', 'right'];
}

function punto(r, lado, f) {
  switch (lado) {
    case 'top': return [r.x + r.w * f, r.y];
    case 'bottom': return [r.x + r.w * f, r.y + r.h];
    case 'left': return [r.x, r.y + r.h * f];
    default: return [r.x + r.w, r.y + r.h * f];
  }
}

// Calcula los puntos de anclaje de todas las aristas visibles: elige el lado de cada extremo
// (o usa el que fijó la autora) y reparte las aristas que comparten lado para que no se encimen.
export function calcularAnclas(nodosRF, aristas, actividad = false) {
  const mapa = new Map(nodosRF.map((n) => [n.id, n]));
  const rects = new Map();
  const rect = (id) => {
    if (!rects.has(id)) {
      const n = mapa.get(id);
      let r = n ? rectAbsoluto(n, mapa) : null;
      // En una interfaz (piruleta) las líneas llegan al círculo, no a la caja que incluye el nombre.
      if (r && n.data?.el?.tipo === 'interfaz') r = { x: r.cx - 8, y: r.y, w: 16, h: 16, cx: r.cx, cy: r.y + 8 };
      rects.set(id, r);
    }
    return rects.get(id);
  };
  // En actividad, las ramas de una decisión salen por los costados (como en PlantUML):
  // la que va más a la izquierda por la izquierda, la de más a la derecha por la derecha.
  const ladoRama = {};
  if (actividad) {
    const salidas = new Map();
    for (const a of aristas) {
      if (a.retorno || a.tipo !== 'flujo') continue;
      if (mapa.get(a.origen)?.data?.el?.tipo !== 'decision') continue;
      if (!salidas.has(a.origen)) salidas.set(a.origen, []);
      salidas.get(a.origen).push(a);
    }
    for (const [origen, lista] of salidas) {
      if (lista.length < 2) continue;
      const ra = rect(origen);
      lista.sort((p, q) => (rect(p.destino)?.cx ?? 0) - (rect(q.destino)?.cx ?? 0));
      const izq = lista[0];
      const der = lista[lista.length - 1];
      ladoRama[izq.id] = (rect(izq.destino)?.cx ?? 0) < ra.cx - 4 ? 'left' : 'bottom';
      ladoRama[der.id] = (rect(der.destino)?.cx ?? 0) > ra.cx + 4 ? 'right' : 'bottom';
      if (ladoRama[izq.id] === 'bottom' && ladoRama[der.id] === 'bottom') ladoRama[der.id] = 'right';
    }
  }
  const extremos = [];
  const lados = {};
  const res = {};
  // Autolazos (transiciones de un estado a sí mismo): se reparten por el lado elegido (derecha por omisión).
  const bucles = new Map();
  for (const a of aristas) {
    if (a.origen !== a.destino) continue;
    const lado = a.ladoOrigen && a.ladoOrigen !== 'auto' ? a.ladoOrigen : 'right';
    const k = `${a.origen}|${lado}`;
    if (!bucles.has(k)) bucles.set(k, []);
    bucles.get(k).push(a);
  }
  for (const [k, lista] of bucles) {
    const lado = k.split('|')[1];
    const r = rect(lista[0].origen);
    if (!r || !r.w) continue;
    lista.forEach((a, i) => { res[a.id] = { bucle: true, r, lado, f: (i + 1) / (lista.length + 1) }; });
  }
  for (const a of aristas) {
    if (a.origen === a.destino) continue;
    const ra = rect(a.origen);
    const rb = rect(a.destino);
    if (!ra || !rb || !ra.w || !rb.w) continue;
    let [lo, ld] = ladosAutomaticos(ra, rb);
    if (actividad && a.tipo === 'flujo' && rb.y >= ra.y + ra.h - 4) [lo, ld] = ['bottom', 'top'];
    if (ladoRama[a.id]) {
      lo = ladoRama[a.id];
      if (rb.y >= ra.y + ra.h - 4) ld = 'top';
    }
    if (a.ladoOrigen && a.ladoOrigen !== 'auto') lo = a.ladoOrigen;
    if (a.ladoDestino && a.ladoDestino !== 'auto') ld = a.ladoDestino;
    lados[a.id] = { lo, ld };
    extremos.push({ arista: a.id, extremo: 'o', nodo: a.origen, lado: lo, otro: rb });
    extremos.push({ arista: a.id, extremo: 'd', nodo: a.destino, lado: ld, otro: ra });
  }
  const grupos = new Map();
  for (const e of extremos) {
    const k = `${e.nodo}|${e.lado}`;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(e);
  }
  const fraccion = {};
  for (const [k, lista] of grupos) {
    const tipo = mapa.get(lista[0].nodo)?.data?.el?.tipo;
    if (PUNTUALES.has(tipo) || lista.length === 1) {
      for (const e of lista) fraccion[`${e.arista}|${e.extremo}`] = 0.5;
      continue;
    }
    const horizontal = k.endsWith('|top') || k.endsWith('|bottom');
    lista.sort((p, q) => (horizontal ? p.otro.cx - q.otro.cx : p.otro.cy - q.otro.cy));
    lista.forEach((e, i) => { fraccion[`${e.arista}|${e.extremo}`] = (i + 1) / (lista.length + 1); });
  }
  for (const a of aristas) {
    if (!lados[a.id]) continue;
    const { lo, ld } = lados[a.id];
    // posOrigen/posDestino (0 a 1) fijan a mano el punto del lado cuando el reparto automático cruza líneas.
    const [sx, sy] = punto(rect(a.origen), lo, a.posOrigen ?? fraccion[`${a.id}|o`] ?? 0.5);
    const [tx, ty] = punto(rect(a.destino), ld, a.posDestino ?? fraccion[`${a.id}|d`] ?? 0.5);
    res[a.id] = { sx, sy, tx, ty, lo, ld };
  }
  return res;
}

export function MarcadoresUML() {
  return (
    <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
      <defs>
        <marker id="m-flecha" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M1 1 L11 6 L1 11" fill="none" stroke="#444" strokeWidth="1.4" />
        </marker>
        <marker id="m-triangulo" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M1 1 L11 6 L1 11 Z" fill="#444" />
        </marker>
        <marker id="m-hueco" viewBox="0 0 16 16" refX="15" refY="8" markerWidth="16" markerHeight="16" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M1 1 L15 8 L1 15 Z" fill="#fff" stroke="#444" strokeWidth="1.3" />
        </marker>
        <marker id="m-rombo" viewBox="0 0 20 12" refX="1" refY="6" markerWidth="20" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M1 6 L10 1 L19 6 L10 11 Z" fill="#444" />
        </marker>
      </defs>
    </svg>
  );
}

export const ESTILO_ARISTA = {
  dependencia: { trazo: '6 4', fin: 'm-flecha' },
  asociacion: { fin: 'm-flecha' },
  herencia: { fin: 'm-hueco' },
  realizacion: { trazo: '6 4', fin: 'm-hueco' },
  composicion: { inicio: 'm-rombo' },
  flujo: { fin: 'm-triangulo' },
  transicion: { fin: 'm-flecha' },
  enlace: {},
  enlaceDiscontinuo: { trazo: '6 4' },
  fuerte: { fin: 'm-triangulo', ancho: 2.8 },
  nota: { trazo: '2 3', color: '#9a9a9a' },
};

// Camino de un autolazo: sale y vuelve por el mismo lado del nodo.
function caminoBucle({ r, lado, f }) {
  const [nx, ny] = NORMAL[lado];
  const [tx, ty] = TANGENTE[lado];
  const [cx, cy] = punto(r, lado, f);
  const s = Math.max(9, Math.min(16, (lado === 'left' || lado === 'right' ? r.h : r.w) * 0.22));
  const d = 48;
  const p1 = [cx - tx * s, cy - ty * s];
  const p2 = [cx + tx * s, cy + ty * s];
  const camino = `M${p1[0]},${p1[1]} C${p1[0] + nx * d},${p1[1] + ny * d} ${p2[0] + nx * d},${p2[1] + ny * d} ${p2[0]},${p2[1]}`;
  const ax = cx + nx * d * 0.75 + nx * 6;
  const ay = cy + ny * d * 0.75 + ny * 6;
  const ancla = { right: '0, -50%', left: '-100%, -50%', top: '-50%, -100%', bottom: '-50%, 0' }[lado];
  return { camino, transformar: `translate(${ax}px, ${ay}px) translate(${ancla})`, clase: lado === 'left' ? 'etq-der' : 'etq-izq' };
}

function etiquetaExtremo(x, y, lado, texto, clase) {
  const [nx, ny] = NORMAL[lado];
  // Un poco hacia fuera del nodo y a un costado de la línea.
  const ox = nx * 14 + (ny !== 0 ? 12 : 0);
  const oy = ny * 14 + (nx !== 0 ? -12 : 0);
  return (
    <div className={`etq-extremo nodrag nopan ${clase || ''}`} style={{ transform: `translate(-50%, -50%) translate(${x + ox}px, ${y + oy}px)` }}>
      {texto}
    </div>
  );
}

export function AristaFlotante({ id, data, selected }) {
  const { getZoom } = useReactFlow();
  const [arrastre, setArrastre] = useState(null);
  if (!data?.ancla) return null;
  const a = data.el;
  const estilo = ESTILO_ARISTA[a.tipo] || {};
  let camino;
  let transformar;
  let claseEtq = '';
  const anc = data.ancla;
  if (anc.bucle) {
    ({ camino, transformar, clase: claseEtq } = caminoBucle(anc));
  } else {
    const { sx, sy, tx, ty, lo, ld } = anc;
    const params = { sourceX: sx, sourceY: sy, targetX: tx, targetY: ty, sourcePosition: POS[lo], targetPosition: POS[ld] };
    const ruta = a.ruta || (a.tipo === 'nota' ? 'recta' : 'ortogonal');
    let lx;
    let ly;
    [camino, lx, ly] =
      ruta === 'recta' ? getStraightPath(params)
        : ruta === 'curva' ? getBezierPath(params)
          : getSmoothStepPath({ ...params, borderRadius: 8, offset: 22 });
    transformar = `translate(-50%, -50%) translate(${lx}px, ${ly}px)`;
    // Las ramas que salen de una decisión llevan la etiqueta junto a la decisión, como en PlantUML.
    if (data.desdeDecision) {
      const junto = {
        bottom: [sx + 6, sy + 3, '0, 0', 'etq-izq'],
        top: [sx + 6, sy - 3, '0, -100%', 'etq-izq'],
        right: [sx + 6, sy - 3, '0, -100%', 'etq-izq'],
        left: [sx - 6, sy - 3, '-100%, -100%', 'etq-der'],
      }[lo];
      transformar = `translate(${junto[0]}px, ${junto[1]}px) translate(${junto[2]})`;
      claseEtq = junto[3];
    }
  }
  // La autora puede arrastrar la etiqueta en modo edición; el desplazamiento se guarda en "etqDesp".
  const desp = arrastre || a.etqDesp;
  if (desp) transformar += ` translate(${desp.x}px, ${desp.y}px)`;
  const alPresionar = (e) => {
    if (!data.edicion || e.button !== 0) return;
    e.stopPropagation();
    const z = getZoom();
    const x0 = e.clientX;
    const y0 = e.clientY;
    const base = a.etqDesp || { x: 0, y: 0 };
    let ultimo = null;
    const mover = (ev) => {
      ultimo = { x: Math.round(base.x + (ev.clientX - x0) / z), y: Math.round(base.y + (ev.clientY - y0) / z) };
      setArrastre(ultimo);
    };
    const soltar = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      setArrastre(null);
      if (ultimo) data.alMoverEtiqueta?.(id, ultimo);
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
  };
  const conRef = a.referencia && data.capas?.referencias;
  const color = selected ? 'var(--acento)' : estilo.color || '#444';
  return (
    <>
      <BaseEdge
        id={id}
        path={camino}
        markerEnd={estilo.fin ? `url(#${estilo.fin})` : undefined}
        markerStart={estilo.inicio ? `url(#${estilo.inicio})` : undefined}
        interactionWidth={16}
        className={a.oculto ? 'arista-oculta' : ''}
        style={{ stroke: color, strokeWidth: (estilo.ancho || 1.3) + (selected ? 0.7 : 0), strokeDasharray: estilo.trazo }}
      />
      <EdgeLabelRenderer>
        {(a.etiqueta || conRef) && (
          <div
            className={`etq-arista nodrag nopan ${claseEtq} ${a.oculto ? 'oculto' : ''} ${selected ? 'sel' : ''} ${data.edicion ? 'movible' : ''}`}
            style={{ transform: transformar }}
            onPointerDown={alPresionar}
            onClick={() => data.alSeleccionar?.(id)}
          >
            {a.etiqueta}
            {conRef && <div className="ref">{a.referencia}</div>}
          </div>
        )}
        {!anc.bucle && a.etqOrigen && etiquetaExtremo(anc.sx, anc.sy, anc.lo, a.etqOrigen)}
        {!anc.bucle && a.etqDestino && etiquetaExtremo(anc.tx, anc.ty, anc.ld, a.etqDestino)}
      </EdgeLabelRenderer>
    </>
  );
}
