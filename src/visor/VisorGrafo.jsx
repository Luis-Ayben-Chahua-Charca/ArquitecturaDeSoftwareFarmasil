import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background, Controls, ReactFlow, ReactFlowProvider, useNodesInitialized, useNodesState, useReactFlow,
} from '@xyflow/react';
import { EdicionContexto, TIPOS_NODO } from './nodos.jsx';
import { AristaFlotante, MarcadoresUML, calcularAnclas } from './aristas.jsx';
import { disponerCarriles, disponerGrafo } from './disposicion.js';
import { colorDe, esVisible } from './comun.js';

const TIPOS_ARISTA = { flotante: AristaFlotante };
const CON_TAMANO = new Set(['grupo', 'barra']);

// Diagramas con «vistaSimple» (VL-02, VL-04) guardan dos disposiciones: la simple (pos/tam) y la que
// se usa con la capa Detalle técnico encendida (posDetalle/tamDetalle), donde las clases crecen.
export function clavesPosicion(datos, capas) {
  return datos.vistaSimple && capas?.detalle ? { P: 'posDetalle', T: 'tamDetalle' } : { P: 'pos', T: 'tam' };
}

export function tienePosiciones(datos, { P, T } = { P: 'pos', T: 'tam' }) {
  return datos.nodos.every((n) => n[P] && (!CON_TAMANO.has(n.tipo) || n[T]))
    && (datos.carriles || []).every((c) => c[P] && c[T]);
}

function profundidad(n, porId) {
  let d = 0;
  let p = n.padre;
  while (p) { d += 1; p = porId.get(p)?.padre; }
  return d;
}

function construirNodos(datos, capas, edicion, midiendo, alTerminarCambio, { P, T }) {
  const porId = new Map(datos.nodos.map((n) => [n.id, n]));
  const lista = [];
  for (const c of datos.carriles || []) {
    lista.push({
      id: `carril:${c.id}`,
      type: 'carril',
      position: c[P] || { x: 0, y: 0 },
      width: c[T]?.w ?? 10,
      height: c[T]?.h ?? 10,
      zIndex: -2,
      selectable: edicion,
      draggable: edicion,
      data: { el: { ...c, tipo: 'carril' }, capas, edicion, alTerminarCambio },
    });
  }
  // Los padres deben ir antes que sus hijos.
  const ordenados = [...datos.nodos].sort((a, b) =>
    (a.tipo === 'grupo' ? 0 : 1) - (b.tipo === 'grupo' ? 0 : 1) || profundidad(a, porId) - profundidad(b, porId));
  for (const n of ordenados) {
    const esGrupo = n.tipo === 'grupo';
    const nodo = {
      id: n.id,
      type: n.tipo,
      position: n[P] || { x: 0, y: 0 },
      hidden: !midiendo && !esVisible(n, capas, edicion),
      zIndex: esGrupo ? (n.miembros ? -1 : profundidad(n, porId)) : 10,
      className: midiendo ? 'midiendo' : '',
      data: { el: { ...n, color: colorDe(n) }, capas, edicion, alTerminarCambio, simple: datos.vistaSimple && !capas.detalle },
    };
    if (n.padre) {
      nodo.parentId = n.padre;
      if (edicion) nodo.expandParent = true;
    }
    if (esGrupo) { nodo.width = n[T]?.w ?? 10; nodo.height = n[T]?.h ?? 10; }
    if (n.tipo === 'barra') { nodo.width = n[T]?.w ?? 160; nodo.height = 8; }
    lista.push(nodo);
  }
  return lista;
}

// Escribe en los datos del diagrama las posiciones calculadas (ELK ya las da relativas al padre;
// en actividad no hay padres) y los tamaños de grupos y barras.
function aplicarPosiciones(datos, pos, { P, T }) {
  return {
    ...datos,
    nodos: datos.nodos.map((n) => {
      const p = pos[n.id];
      if (!p) return n;
      const out = { ...n, [P]: { x: p.x, y: p.y } };
      if (CON_TAMANO.has(n.tipo)) out[T] = { w: p.w, h: p.h };
      return out;
    }),
    carriles: datos.carriles?.map((c) => {
      const p = pos[`carril:${c.id}`];
      return p ? { ...c, [P]: { x: p.x, y: p.y }, [T]: { w: p.w, h: p.h } } : c;
    }),
  };
}

function Interior({ datos, capas, edicion, seleccion, alSeleccionar, alCambiarDatos, reorganizar }) {
  const claves = useMemo(() => clavesPosicion(datos, capas), [datos.vistaSimple, capas.detalle]); // eslint-disable-line react-hooks/exhaustive-deps
  const { P, T } = claves;
  const [fase, setFase] = useState(() => (tienePosiciones(datos, claves) ? 'listo' : 'midiendo'));
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const inicializados = useNodesInitialized();
  const { getNodes, fitView } = useReactFlow();
  const ajustado = useRef(false);

  // Sincroniza posiciones y tamaños de React Flow hacia los datos (al soltar o redimensionar).
  const sincronizar = useCallback(() => {
    setTimeout(() => {
      const rf = new Map(getNodes().map((n) => [n.id, n]));
      const leer = (r) => ({
        [P]: { x: Math.round(r.position.x), y: Math.round(r.position.y) },
        [T]: { w: Math.round(r.width ?? r.measured?.width ?? 0), h: Math.round(r.height ?? r.measured?.height ?? 0) },
      });
      alCambiarDatos((d) => ({
        ...d,
        nodos: d.nodos.map((n) => {
          const r = rf.get(n.id);
          if (!r) return n;
          const l = leer(r);
          return CON_TAMANO.has(n.tipo) ? { ...n, ...l } : { ...n, [P]: l[P] };
        }),
        carriles: d.carriles?.map((c) => {
          const r = rf.get(`carril:${c.id}`);
          return r ? { ...c, ...leer(r) } : c;
        }),
      }), true);
    }, 0);
  }, [getNodes, alCambiarDatos, P, T]);

  // (Re)construye los nodos a partir de los datos, conservando medidas y selección.
  useEffect(() => {
    setNodes((prev) => {
      const previos = new Map(prev.map((n) => [n.id, n]));
      return construirNodos(datos, capas, edicion, fase === 'midiendo', sincronizar, claves).map((n) => {
        const p = previos.get(n.id);
        return p ? { ...n, measured: p.measured, selected: p.selected } : n;
      });
    });
  }, [datos, capas, edicion, fase, setNodes, sincronizar, claves]);

  // Disposición automática cuando faltan posiciones.
  useEffect(() => {
    if (fase !== 'midiendo' || !inicializados || nodes.length === 0) return;
    const actuales = getNodes();
    if (actuales.some((n) => n.hidden || !n.measured?.width)) return; // aún midiendo
    let cancelado = false;
    const medidas = {};
    for (const n of actuales) medidas[n.id] = { width: n.measured.width, height: n.measured.height };
    (async () => {
      const pos = datos.tipo === 'actividad' ? disponerCarriles(datos, medidas) : await disponerGrafo(datos, medidas);
      if (cancelado) return;
      alCambiarDatos((d) => aplicarPosiciones(d, pos, claves), edicion);
      ajustado.current = false;
      setFase('listo');
    })();
    return () => { cancelado = true; };
  }, [fase, inicializados, nodes, datos, getNodes, alCambiarDatos, edicion, claves]);

  // "Reorganizar" desde el panel de edición.
  const ultimaOrden = useRef(reorganizar);
  useEffect(() => {
    if (reorganizar !== ultimaOrden.current) {
      ultimaOrden.current = reorganizar;
      setFase('midiendo');
    }
  }, [reorganizar]);

  useEffect(() => {
    if (fase === 'listo' && inicializados && !ajustado.current) {
      ajustado.current = true;
      // Tras una disposición, React Flow necesita un momento para registrar las nuevas posiciones.
      setTimeout(() => fitView({ padding: 0.06, duration: 0 }), 80);
    }
  }, [fase, inicializados, fitView]);

  const visiblesPorId = useMemo(() => {
    const s = new Set();
    for (const n of datos.nodos) if (esVisible(n, capas, edicion)) s.add(n.id);
    return s;
  }, [datos, capas, edicion]);

  const aristasVisibles = useMemo(
    () => (fase === 'midiendo' ? [] : datos.aristas.filter((a) =>
      esVisible(a, capas, edicion) && visiblesPorId.has(a.origen) && visiblesPorId.has(a.destino))),
    [datos, capas, edicion, visiblesPorId, fase],
  );

  const tipoPorId = useMemo(() => new Map(datos.nodos.map((n) => [n.id, n.tipo])), [datos]);
  const anclas = useMemo(
    () => calcularAnclas(nodes, aristasVisibles, datos.tipo === 'actividad'),
    [nodes, aristasVisibles, datos.tipo],
  );
  const seleccionarArista = useCallback((id) => alSeleccionar({ tipo: 'arista', id }), [alSeleccionar]);
  const moverEtiqueta = useCallback((id, desp) => {
    alCambiarDatos((d) => ({ ...d, aristas: d.aristas.map((a) => (a.id === id ? { ...a, etqDesp: desp } : a)) }), true);
  }, [alCambiarDatos]);
  // Relación nueva: se arrastra desde el tirador de un nodo y se suelta sobre cualquier parte de otro.
  const conectar = useCallback((evento, estado) => {
    const origen = estado.fromNode?.id;
    const punto = 'changedTouches' in evento ? evento.changedTouches[0] : evento;
    const destino = document.elementFromPoint(punto.clientX, punto.clientY)?.closest('.react-flow__node')?.getAttribute('data-id');
    if (!origen || !destino || destino.startsWith('carril:')) return;
    const tipo = datos.tipo === 'actividad' ? 'flujo' : datos.nodos.some((n) => n.tipo === 'estado') ? 'transicion' : 'dependencia';
    let k = datos.aristas.length + 1;
    while (datos.aristas.some((a) => a.id === `r${k}`)) k += 1;
    const id = `r${k}`;
    alCambiarDatos((d) => ({ ...d, aristas: [...d.aristas, { id, origen, destino, tipo }] }), true);
    alSeleccionar({ tipo: 'arista', id });
  }, [datos, alCambiarDatos, alSeleccionar]);

  const edges = useMemo(() => aristasVisibles.map((a) => ({
    id: a.id,
    source: a.origen,
    target: a.destino,
    type: 'flotante',
    zIndex: 5,
    selected: seleccion?.tipo === 'arista' && seleccion.id === a.id,
    data: {
      el: a,
      ancla: anclas[a.id],
      capas,
      edicion,
      desdeDecision: tipoPorId.get(a.origen) === 'decision',
      alSeleccionar: seleccionarArista,
      alMoverEtiqueta: moverEtiqueta,
    },
  })), [aristasVisibles, anclas, seleccion, tipoPorId, seleccionarArista, moverEtiqueta, capas, edicion]);

  return (
    <EdicionContexto.Provider value={edicion}>
    <ReactFlow
      className={edicion ? 'rf-edicion' : ''}
      nodes={nodes}
      edges={edges}
      nodeTypes={TIPOS_NODO}
      edgeTypes={TIPOS_ARISTA}
      onNodesChange={onNodesChange}
      onNodeClick={(_, n) => alSeleccionar({ tipo: n.type === 'carril' ? 'carril' : 'nodo', id: n.id })}
      onEdgeClick={(_, e) => alSeleccionar({ tipo: 'arista', id: e.id })}
      onPaneClick={() => alSeleccionar(null)}
      onNodeDragStop={sincronizar}
      nodesDraggable={edicion}
      nodesConnectable={edicion}
      zIndexMode="manual"
      onConnectEnd={edicion ? conectar : undefined}
      connectionLineStyle={{ stroke: '#5d4fc4', strokeWidth: 1.5, strokeDasharray: '5 4' }}
      edgesFocusable={false}
      deleteKeyCode={null}
      selectionKeyCode={edicion ? 'Shift' : null}
      multiSelectionKeyCode={edicion ? 'Control' : null}
      minZoom={0.1}
      maxZoom={3}
      fitView
      fitViewOptions={{ padding: 0.06 }}
      proOptions={{ hideAttribution: false }}
    >
      <MarcadoresUML />
      <Background gap={24} size={1} color="#d9d8e6" />
      <Controls showInteractive={false} position="bottom-left" />
    </ReactFlow>
    </EdicionContexto.Provider>
  );
}

export default function VisorGrafo(props) {
  return (
    <ReactFlowProvider>
      <Interior {...props} />
    </ReactFlowProvider>
  );
}
