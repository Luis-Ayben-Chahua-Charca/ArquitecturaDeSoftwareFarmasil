import { Handle, NodeResizer, Position } from '@xyflow/react';

// React Flow necesita un "handle" por nodo para aceptar aristas; las aristas flotantes calculan
// sus propios extremos, así que estos quedan invisibles en el centro.
function Anclas() {
  return (
    <>
      <Handle type="target" position={Position.Top} className="ancla-oculta" isConnectable={false} />
      <Handle type="source" position={Position.Bottom} className="ancla-oculta" isConnectable={false} />
    </>
  );
}

function clases(base, data, extra = '') {
  return `${base} ${data.el.oculto ? 'oculto' : ''} ${extra}`;
}

function Redimensionar({ data, selected, soloHorizontal, minW = 40, minH = 20 }) {
  if (!data.edicion) return null;
  return (
    <NodeResizer
      isVisible={selected}
      minWidth={minW}
      minHeight={soloHorizontal ? 8 : minH}
      maxHeight={soloHorizontal ? 8 : undefined}
      lineClassName="redim-linea"
      handleClassName="redim-asa"
      onResizeEnd={() => data.alTerminarCambio?.()}
    />
  );
}

const LETRA = { clase: 'C', abstracta: 'A', interfaz: 'I', basedatos: 'D' };

export function NodoClase({ data }) {
  const el = data.el;
  const secciones = (el.secciones || []).filter((s) => (!s.capa || data.capas[s.capa]) && (!s.oculto || data.edicion));
  return (
    <div className={clases('n-clase', data, `v-${el.variante || 'clase'}`)}>
      <Anclas />
      <div className="n-clase-cab">
        <span className={`insignia i-${el.variante || 'clase'}`}>{LETRA[el.variante] || 'C'}</span>
        <div className="n-clase-titulos">
          {el.estereotipo && <div className="estereotipo">«{el.estereotipo}»</div>}
          <div className="n-clase-nombre">{el.etiqueta}</div>
        </div>
      </div>
      {secciones.map((s, i) => (
        <div key={i} className={`n-clase-sec ${s.oculto ? 'oculto' : ''}`}>
          {s.lineas.map((l, j) => <div key={j}>{l}</div>)}
        </div>
      ))}
    </div>
  );
}

export function NodoGrupo({ data, selected }) {
  const el = data.el;
  return (
    <div className={clases('n-grupo', data, `g-${el.estilo}`)}>
      <Redimensionar data={data} selected={selected} minW={120} minH={60} />
      <div className="n-grupo-etq">
        {el.estereotipo && <span className="estereotipo">«{el.estereotipo}» </span>}
        {el.etiqueta}
      </div>
    </div>
  );
}

export function NodoCarril({ data, selected }) {
  return (
    <div className="n-carril">
      <Redimensionar data={data} selected={selected} minW={140} minH={200} />
      <div className="n-carril-cab">{data.el.etiqueta}</div>
    </div>
  );
}

export function NodoNota({ data }) {
  const el = data.el;
  return (
    <div className={clases('n-nota', data, el.estilo === 'leyenda' ? 'leyenda' : '')}>
      <Anclas />
      {el.etiqueta}
    </div>
  );
}

export function NodoAccion({ data }) {
  const el = data.el;
  return (
    <div className={clases('n-accion', data)}>
      <Anclas />
      <div>{el.etiqueta}</div>
      {el.detalle && data.capas.detalle && <div className="n-detalle">{el.detalle}</div>}
    </div>
  );
}

export function NodoDecision({ data }) {
  return (
    <div className={clases('n-decision', data)}>
      <Anclas />
      <svg className="n-decision-fondo" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="0,50 12,0 88,0 100,50 88,100 12,100" vectorEffect="non-scaling-stroke" />
      </svg>
      <span>{data.el.etiqueta}</span>
    </div>
  );
}

export function NodoUnion({ data }) {
  return (
    <div className={clases('n-union', data)}>
      <Anclas />
      <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
        <polygon points="11,1 21,11 11,21 1,11" />
      </svg>
    </div>
  );
}

export function NodoInicio({ data }) {
  return <div className={clases('n-inicio', data)}><Anclas /></div>;
}

export function NodoFin({ data }) {
  return <div className={clases('n-fin', data)}><Anclas /><div /></div>;
}

export function NodoBarra({ data, selected }) {
  return (
    <div className={clases('n-barra', data)}>
      <Redimensionar data={data} selected={selected} soloHorizontal minW={60} />
      <Anclas />
    </div>
  );
}

export const TIPOS_NODO = {
  clase: NodoClase,
  grupo: NodoGrupo,
  carril: NodoCarril,
  nota: NodoNota,
  accion: NodoAccion,
  decision: NodoDecision,
  union: NodoUnion,
  inicio: NodoInicio,
  fin: NodoFin,
  barra: NodoBarra,
};
