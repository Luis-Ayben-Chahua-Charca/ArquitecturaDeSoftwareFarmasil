import { useEffect, useMemo } from 'react';
import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow } from '@xyflow/react';
import { anchoTexto, colorDe, esVisible } from './comun.js';

// Letra algo mayor que en los grafos: el diagrama es largo y al ajustarlo a la pantalla se achica mucho.
const FUENTE_SQ = '14.5px "Segoe UI", Arial, sans-serif';
const FUENTE_NEGRITA = 'bold 14.5px "Segoe UI", Arial, sans-serif';
const LINEA = 18;
const ALTO_CAB = 52;
const Y_CAB = 12;

function textoMensaje(m, capas) {
  return capas.detalle && m.literal ? m.literal : m.etiqueta;
}

// Calcula la geometría completa del diagrama de secuencia para el estado actual de las capas.
export function disponerSecuencia(datos, capas, edicion) {
  const vis = (el) => esVisible(el, capas, edicion);
  const partes = datos.participantes;
  const idx = Object.fromEntries(partes.map((p, i) => [p.id, i]));

  const planos = [];
  const recorrerPlano = (lista) => {
    for (const el of lista) {
      if (!vis(el)) continue;
      if (el.tipo === 'mensaje') planos.push(el);
      else if (el.tipo === 'fragmento') el.operandos.forEach((op) => recorrerPlano(op.elementos));
    }
  };
  recorrerPlano(datos.elementos);
  const numero = new Map(planos.map((m, i) => [m.id, i + 1]));
  const prefijo = (m) => (datos.autonumerar ? `${numero.get(m.id)}  ` : '');

  // Columnas: cada mensaje exige que sus extremos estén al menos tan separados como su etiqueta.
  const anchoCab = partes.map((p) => Math.max(100, anchoTexto(p.etiqueta, FUENTE_NEGRITA) + 32));
  const c = [anchoCab[0] / 2 + 40];
  for (let i = 1; i < partes.length; i++) c[i] = c[i - 1] + (anchoCab[i - 1] + anchoCab[i]) / 2 + 34;
  const reqs = planos
    .map((m) => {
      const a = idx[m.de];
      const b = idx[m.a];
      return { lo: Math.min(a, b), hi: Math.max(a, b), w: anchoTexto(prefijo(m) + textoMensaje(m, capas), FUENTE_SQ) + 44 };
    })
    .filter((r) => r.hi > r.lo)
    .sort((p, q) => (p.hi - p.lo) - (q.hi - q.lo));
  for (const r of reqs) {
    const d = c[r.hi] - c[r.lo];
    if (d >= r.w) continue;
    const extra = r.w - d;
    for (let k = r.lo + 1; k < c.length; k++) c[k] += (extra * Math.min(k - r.lo, r.hi - r.lo)) / (r.hi - r.lo);
  }

  const mensajes = [];
  const fragmentos = [];
  const notas = [];
  let y = Y_CAB + ALTO_CAB + 28;

  const contieneVisible = (lista) => lista.some((el) =>
    vis(el) && (el.tipo !== 'fragmento' || el.operandos.some((op) => contieneVisible(op.elementos))));

  // Devuelve [colMin, colMax, profundidadInterior] de lo recorrido.
  const recorrer = (lista) => {
    let lo = Infinity;
    let hi = -Infinity;
    let prof = 0;
    for (const el of lista) {
      if (!vis(el)) continue;
      if (el.tipo === 'mensaje') {
        const texto = prefijo(el) + textoMensaje(el, capas);
        const nl = texto.split('\n').length;
        y += nl * LINEA + 2;
        mensajes.push({ el, numero: numero.get(el.id), x1: c[idx[el.de]], x2: c[idx[el.a]], y, lineas: textoMensaje(el, capas).split('\n') });
        y += 12;
        lo = Math.min(lo, idx[el.de], idx[el.a]);
        hi = Math.max(hi, idx[el.de], idx[el.a]);
      } else if (el.tipo === 'nota') {
        const lineas = el.etiqueta.split('\n');
        const cols = el.sobre.map((p) => idx[p]);
        const xa = c[Math.min(...cols)] - 40;
        const ancho = Math.max(c[Math.max(...cols)] + 40 - xa, anchoTexto(el.etiqueta, FUENTE_SQ) + 26);
        y += 6;
        notas.push({ el, x: xa, y, w: ancho, h: lineas.length * LINEA + 14, lineas });
        y += lineas.length * LINEA + 14 + 14;
      } else if (el.tipo === 'fragmento') {
        if (!contieneVisible(el.operandos.flatMap((op) => op.elementos))) continue;
        y += 6;
        const top = y;
        y += 30;
        const ops = [];
        let flo = Infinity;
        let fhi = -Infinity;
        let fprof = 0;
        el.operandos.forEach((op, i) => {
          if (!contieneVisible(op.elementos)) return;
          if (i > 0 && ops.length > 0) { y += 4; ops.push({ y, guarda: op.guarda }); y += 24; }
          if (ops.length === 0) ops.push({ y: null, guarda: op.guarda });
          const [a, b, p] = recorrer(op.elementos);
          flo = Math.min(flo, a);
          fhi = Math.max(fhi, b);
          fprof = Math.max(fprof, p);
        });
        y += 6;
        const margen = 18 + 12 * fprof;
        const frag = { el, top, bottom: y, ops, lo: flo, hi: fhi, margen };
        fragmentos.push(frag);
        y += 8;
        lo = Math.min(lo, flo);
        hi = Math.max(hi, fhi);
        prof = Math.max(prof, fprof + 1);
      }
    }
    return [lo, hi, prof];
  };
  recorrer(datos.elementos);
  const altoTotal = y + 24;

  for (const f of fragmentos) {
    f.x = c[f.lo] - f.margen - 30;
    const anchoGuarda = anchoTexto(`${f.el.clase}  [${f.ops[0]?.guarda || ''}]`, FUENTE_NEGRITA) + 40;
    f.w = Math.max(c[f.hi] + f.margen + 30 - f.x, anchoGuarda);
  }

  const anchoTotal = Math.max(
    c[c.length - 1] + anchoCab[anchoCab.length - 1] / 2 + 40,
    ...notas.map((n) => n.x + n.w + 20),
    ...fragmentos.map((f) => f.x + f.w + 20),
  );
  return { partes, c, anchoCab, mensajes, fragmentos, notas, alto: altoTotal, ancho: anchoTotal };
}

function Participante({ p, x, ancho, sel, alSeleccionar }) {
  const comun = { onClick: (e) => { e.stopPropagation(); alSeleccionar({ tipo: 'participante', id: p.id }); }, className: `sq-part ${sel ? 'sel' : ''}` };
  if (p.tipo === 'actor') {
    return (
      <g {...comun}>
        <circle cx={x} cy={Y_CAB + 6} r="6" />
        <line x1={x} y1={Y_CAB + 12} x2={x} y2={Y_CAB + 26} />
        <line x1={x - 10} y1={Y_CAB + 17} x2={x + 10} y2={Y_CAB + 17} />
        <line x1={x} y1={Y_CAB + 26} x2={x - 8} y2={Y_CAB + 36} />
        <line x1={x} y1={Y_CAB + 26} x2={x + 8} y2={Y_CAB + 36} />
        <text x={x} y={Y_CAB + ALTO_CAB + 4} textAnchor="middle" className="sq-part-txt">{p.etiqueta}</text>
      </g>
    );
  }
  if (p.tipo === 'basedatos') {
    const w = ancho - 10;
    const x0 = x - w / 2;
    return (
      <g {...comun}>
        <path d={`M${x0} ${Y_CAB + 7} v${ALTO_CAB - 14} a${w / 2} 7 0 0 0 ${w} 0 v-${ALTO_CAB - 14}`} className="sq-caja" />
        <ellipse cx={x} cy={Y_CAB + 7} rx={w / 2} ry="7" className="sq-caja" />
        <text x={x} y={Y_CAB + ALTO_CAB / 2 + 8} textAnchor="middle" className="sq-part-txt">{p.etiqueta}</text>
      </g>
    );
  }
  return (
    <g {...comun}>
      <rect x={x - ancho / 2} y={Y_CAB} width={ancho} height={ALTO_CAB - 8} rx="4" className="sq-caja" style={colorDe(p) ? { fill: colorDe(p) } : undefined} />
      <text x={x} y={Y_CAB + (ALTO_CAB - 8) / 2 + 4} textAnchor="middle" className="sq-part-txt">{p.etiqueta}</text>
    </g>
  );
}

function Lamina({ data }) {
  const { g, seleccion, alSeleccionar } = data;
  const esSel = (id) => seleccion?.id === id;
  const clic = (tipo, id) => (e) => { e.stopPropagation(); alSeleccionar({ tipo, id }); };
  return (
    <svg width={g.ancho} height={g.alto} className="sq" onClick={() => alSeleccionar(null)}>
      <defs>
        <marker id="sq-punta" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
          <path d="M1 1 L11 6 L1 11 Z" fill="#444" />
        </marker>
        <marker id="sq-punta-sel" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
          <path d="M1 1 L11 6 L1 11 Z" fill="#8577E0" />
        </marker>
      </defs>
      {g.fragmentos.map((f) => (
        <g key={f.el.id} className={`sq-frag ${f.el.oculto ? 'oculto' : ''} ${esSel(f.el.id) ? 'sel' : ''}`} onClick={clic('fragmento', f.el.id)}>
          <rect x={f.x} y={f.top} width={f.w} height={f.bottom - f.top} className="sq-frag-marco" />
          <path d={`M${f.x} ${f.top} h${anchoTexto(f.el.clase, FUENTE_NEGRITA) + 22} v15 l-8 8 H${f.x} Z`} className="sq-frag-tab" />
          <text x={f.x + 7} y={f.top + 17} className="sq-frag-clase">{f.el.clase}</text>
          {f.ops[0]?.guarda && (
            <text x={f.x + anchoTexto(f.el.clase, FUENTE_NEGRITA) + 32} y={f.top + 17} className="sq-guarda">[{f.ops[0].guarda}]</text>
          )}
          {f.ops.slice(1).map((op, i) => (
            <g key={i}>
              <line x1={f.x} x2={f.x + f.w} y1={op.y} y2={op.y} className="sq-separador" />
              <text x={f.x + 10} y={op.y + 16} className="sq-guarda">[{op.guarda}]</text>
            </g>
          ))}
        </g>
      ))}
      {g.partes.map((p, i) => (
        <line key={p.id} x1={g.c[i]} x2={g.c[i]} y1={Y_CAB + ALTO_CAB - (p.tipo === 'participante' ? 8 : 0) + (p.tipo === 'actor' ? 10 : 0)} y2={g.alto - 10} className="sq-vida" />
      ))}
      {g.partes.map((p, i) => (
        <Participante key={p.id} p={p} x={g.c[i]} ancho={g.anchoCab[i]} sel={esSel(p.id)} alSeleccionar={alSeleccionar} />
      ))}
      {g.mensajes.map((m) => {
        const izq = Math.min(m.x1, m.x2);
        const centro = (m.x1 + m.x2) / 2;
        const sel = esSel(m.el.id);
        return (
          <g key={m.el.id} className={`sq-msj ${m.el.oculto ? 'oculto' : ''} ${sel ? 'sel' : ''}`} onClick={clic('mensaje', m.el.id)}>
            <rect x={izq} y={m.y - m.lineas.length * LINEA - 6} width={Math.abs(m.x2 - m.x1)} height={m.lineas.length * LINEA + 12} className="sq-zona" />
            <line x1={m.x1} x2={m.x2 + (m.x2 > m.x1 ? -1 : 1)} y1={m.y} y2={m.y}
              className={m.el.respuesta ? 'sq-linea resp' : 'sq-linea'} markerEnd={`url(#${sel ? 'sq-punta-sel' : 'sq-punta'})`} />
            <text x={centro} y={m.y - 6 - (m.lineas.length - 1) * LINEA} textAnchor="middle" className="sq-msj-txt">
              {m.lineas.map((l, i) => (
                <tspan key={i} x={centro} dy={i === 0 ? 0 : LINEA}>
                  {i === 0 && m.numero && <tspan className="sq-num">{m.numero}  </tspan>}
                  {l}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
      {g.notas.map((n) => (
        <g key={n.el.id} className={`sq-nota ${n.el.oculto ? 'oculto' : ''} ${esSel(n.el.id) ? 'sel' : ''}`} onClick={clic('nota', n.el.id)}>
          <path d={`M${n.x} ${n.y} h${n.w - 10} l10 10 v${n.h - 10} h-${n.w} Z`} className="sq-nota-fondo" />
          <text x={n.x + 12} y={n.y + 18} className="sq-nota-txt">
            {n.lineas.map((l, i) => <tspan key={i} x={n.x + 12} dy={i === 0 ? 0 : LINEA}>{l}</tspan>)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const TIPOS = { lamina: Lamina };

function Interior({ datos, capas, edicion, seleccion, alSeleccionar }) {
  const g = useMemo(() => disponerSecuencia(datos, capas, edicion), [datos, capas, edicion]);
  const { fitView } = useReactFlow();
  const nodes = useMemo(() => [{
    id: 'lamina',
    type: 'lamina',
    position: { x: 0, y: 0 },
    draggable: false,
    selectable: false,
    width: g.ancho,
    height: g.alto,
    data: { g, seleccion, alSeleccionar },
  }], [g, seleccion, alSeleccionar]);
  useEffect(() => {
    requestAnimationFrame(() => fitView({ padding: 0.04 }));
  }, [datos.codigo, fitView]);
  return (
    <ReactFlow
      nodes={nodes}
      edges={[]}
      nodeTypes={TIPOS}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      onPaneClick={() => alSeleccionar(null)}
      minZoom={0.1}
      maxZoom={3}
      fitView
      fitViewOptions={{ padding: 0.04 }}
    >
      <Background gap={24} size={1} color="#d9d8e6" />
      <Controls showInteractive={false} position="bottom-left" />
    </ReactFlow>
  );
}

export default function VisorSecuencia(props) {
  return (
    <ReactFlowProvider>
      <Interior {...props} />
    </ReactFlowProvider>
  );
}
