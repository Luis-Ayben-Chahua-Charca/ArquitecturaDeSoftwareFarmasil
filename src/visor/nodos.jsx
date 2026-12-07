import { createContext, useContext } from 'react';
import { Handle, NodeResizer, Position } from '@xyflow/react';

// En modo edición cada nodo muestra un tirador para arrastrar una relación nueva hasta otro nodo.
export const EdicionContexto = createContext(false);

// React Flow necesita un "handle" por nodo para aceptar aristas; las aristas flotantes calculan
// sus propios extremos, así que estos quedan invisibles en el centro.
function Anclas() {
  return (
    <>
      <Handle type="target" position={Position.Top} className="ancla-oculta" isConnectable={false} />
      <Handle type="source" position={Position.Bottom} className="ancla-oculta" isConnectable={false} />
      {useContext(EdicionContexto) && (
        <Handle type="source" id="conectar" position={Position.Right} className="ancla-conectar" title="Arrastra hasta otro elemento para crear una relación" />
      )}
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

// Códigos de trazabilidad (ESP, RNF, DEC…) que solo se muestran con la capa «Referencias».
function Referencia({ data }) {
  if (!data.el.referencia || !data.capas.referencias) return null;
  return <div className="n-ref">{data.el.referencia}</div>;
}

// Texto por partes: cada parte puede pertenecer a una capa (p. ej. líneas técnicas de una nota).
function Partes({ data }) {
  const el = data.el;
  if (!el.partes) return el.etiqueta ?? null;
  return el.partes
    .filter((p) => (!p.capa || data.capas[p.capa]) && (!p.oculto || data.edicion))
    .map((p, i) => <div key={i} className={`n-parte ${p.capa ? `parte-${p.capa}` : ''} ${p.oculto ? 'oculto' : ''}`}>{p.texto}</div>);
}

// En agrupaciones el color va aclarado para que el contenido se lea encima.
function estiloColor(el, aclarar = false) {
  if (!el.color && !el.ancho) return undefined;
  const fondo = el.color && aclarar && /^#[0-9a-f]{6}$/i.test(el.color) ? `${el.color}66` : el.color;
  return { background: fondo, minWidth: el.ancho };
}

// Vista simple (VL-02 y VL-04 sin Detalle técnico): de cada miembro queda solo el nombre, sin
// visibilidad, tipos ni parámetros; las firmas completas aparecen al encender Detalle técnico.
function nombreMiembro(linea) {
  const t = linea.replace(/^[+\-#~]\s*/, '').trim();
  const m = t.match(/^([^\s(:]+)\s*(\()?/);
  if (!m) return t;
  return m[2] ? `${m[1]}()` : m[1];
}

export function NodoClase({ data }) {
  const el = data.el;
  const secciones = (el.secciones || []).filter((s) => (!s.capa || data.capas[s.capa]) && (!s.oculto || data.edicion))
    .map((s) => (data.simple && !s.capa ? { ...s, lineas: [s.lineas.map(nombreMiembro).join(', ')], lista: true } : s))
    .filter((s) => s.lineas.some((l) => l));
  return (
    <div className={clases('n-clase', data, `v-${el.variante || 'clase'}`)} style={estiloColor(el)}>
      <Anclas />
      <div className="n-clase-cab">
        <span className={`insignia i-${el.variante || 'clase'}`}>{LETRA[el.variante] || 'C'}</span>
        <div className="n-clase-titulos">
          {el.estereotipo && <div className="estereotipo">«{el.estereotipo}»</div>}
          <div className="n-clase-nombre">{el.etiqueta}</div>
        </div>
      </div>
      {el.descripcion && <div className="n-clase-desc">{el.descripcion}</div>}
      {secciones.map((s, i) => (
        <div key={i} className={`n-clase-sec ${s.lista ? 'lista' : ''} ${s.capa ? `sec-${s.capa}` : ''} ${s.oculto ? 'oculto' : ''}`}>
          {s.lineas.map((l, j) => <div key={j}>{l}</div>)}
        </div>
      ))}
    </div>
  );
}

export function NodoGrupo({ data, selected }) {
  const el = data.el;
  return (
    <div className={clases('n-grupo', data, `g-${el.estilo}`)} style={estiloColor(el, true)}>
      <Redimensionar data={data} selected={selected} minW={120} minH={60} />
      <Anclas />
      <div className="n-grupo-etq">
        {el.estereotipo && <span className="estereotipo">«{el.estereotipo}» </span>}
        {el.etiqueta}
        {el.descripcion && <div className="n-grupo-desc">{el.descripcion}</div>}
        <Referencia data={data} />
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
      <Partes data={data} />
      <Referencia data={data} />
    </div>
  );
}

export function NodoAccion({ data }) {
  const el = data.el;
  return (
    <div className={clases('n-accion', data)} style={estiloColor(data.el)}>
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

// Estado de una máquina de estados: nombre y, debajo, su descripción.
export function NodoEstado({ data }) {
  const el = data.el;
  return (
    <div className={clases('n-estado', data)} style={estiloColor(el)}>
      <Anclas />
      <div className="n-estado-nombre">{el.etiqueta}</div>
      {el.descripcion && <div className="n-estado-desc">{el.descripcion}</div>}
      <Referencia data={data} />
    </div>
  );
}

function IconoComponente() {
  return (
    <svg className="icono-comp" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <rect x="4" y="1.5" width="10.5" height="13" fill="#fff" stroke="#444" />
      <rect x="1.5" y="4" width="5" height="2.6" fill="#fff" stroke="#444" />
      <rect x="1.5" y="9.4" width="5" height="2.6" fill="#fff" stroke="#444" />
    </svg>
  );
}

function IconoArtefacto() {
  return (
    <svg className="icono-comp" viewBox="0 0 14 16" width="13" height="15" aria-hidden="true">
      <path d="M1.5 1.5 H9 L12.5 5 V14.5 H1.5 Z M9 1.5 V5 H12.5" fill="#fff" stroke="#444" />
    </svg>
  );
}

// Caja rectangular genérica: componente, artefacto o rectángulo simple.
function Caja({ data, clase, icono }) {
  const el = data.el;
  return (
    <div className={clases('n-caja', data, clase)} style={estiloColor(el)}>
      <Anclas />
      {icono}
      {el.estereotipo && <div className="estereotipo">«{el.estereotipo}»</div>}
      <div className="n-caja-nombre">{el.etiqueta}</div>
      {el.descripcion && <div className="n-caja-desc">{el.descripcion}</div>}
      {el.detalle && data.capas.detalle && <div className="n-detalle">{el.detalle}</div>}
      <Referencia data={data} />
    </div>
  );
}

export function NodoComponente(props) {
  return <Caja {...props} clase="c-componente" icono={<IconoComponente />} />;
}

export function NodoArtefacto(props) {
  return <Caja {...props} clase="c-artefacto" icono={<IconoArtefacto />} />;
}

export function NodoRectangulo(props) {
  return <Caja {...props} clase="c-rectangulo" />;
}

// Interfaz proporcionada en notación de "piruleta": círculo con el nombre debajo.
export function NodoInterfaz({ data }) {
  return (
    <div className={clases('n-interfaz', data)}>
      <Anclas />
      <div className="n-interfaz-circulo" />
      <div className="n-interfaz-nombre">{data.el.etiqueta}</div>
    </div>
  );
}

export function NodoActor({ data }) {
  return (
    <div className={clases('n-actor', data)}>
      <Anclas />
      <svg viewBox="0 0 30 46" width="30" height="46" aria-hidden="true">
        <circle cx="15" cy="7" r="6" />
        <path d="M15 13 V30 M3 19 H27 M15 30 L5 44 M15 30 L25 44" />
      </svg>
      <div className="n-actor-nombre">{data.el.etiqueta}</div>
      {data.el.descripcion && <div className="n-caja-desc">{data.el.descripcion}</div>}
    </div>
  );
}

export function NodoCilindro({ data }) {
  const el = data.el;
  return (
    <div className={clases('n-cilindro', data)} style={estiloColor(el)}>
      <Anclas />
      <div className="n-caja-nombre">{el.etiqueta}</div>
      {el.descripcion && <div className="n-caja-desc">{el.descripcion}</div>}
      <Referencia data={data} />
    </div>
  );
}

export const TIPOS_NODO = {
  estado: NodoEstado,
  componente: NodoComponente,
  artefacto: NodoArtefacto,
  rectangulo: NodoRectangulo,
  interfaz: NodoInterfaz,
  actor: NodoActor,
  cilindro: NodoCilindro,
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
