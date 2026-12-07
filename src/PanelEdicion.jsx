import { CAPAS } from './catalogo.js';
import { useState } from 'react';
import { GRIS, NOMBRE_TIPO_ARISTA, PALETA_MODULOS, buscarElementoSecuencia, cambiarElementoSecuencia, colorDe, modulosDe } from './visor/comun.js';

const LADOS = [['auto', 'Automático'], ['top', 'Arriba'], ['right', 'Derecha'], ['bottom', 'Abajo'], ['left', 'Izquierda']];
const RUTAS = [['ortogonal', 'Ortogonal'], ['recta', 'Recta'], ['curva', 'Curva']];

function Campo({ etiqueta, children }) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {children}
    </label>
  );
}

function Texto({ valor, alCambiar, filas = 2 }) {
  return <textarea rows={filas} value={valor ?? ''} onChange={(e) => alCambiar(e.target.value)} />;
}

function Capa({ valor, alCambiar }) {
  return (
    <Campo etiqueta="Capa">
      <select value={valor || ''} onChange={(e) => alCambiar(e.target.value || undefined)}>
        <option value="">Siempre visible (esencial)</option>
        {Object.entries(CAPAS).map(([k, c]) => <option key={k} value={k}>{c.nombre}</option>)}
      </select>
    </Campo>
  );
}

function Oculto({ valor, alCambiar }) {
  return (
    <label className="casilla">
      <input type="checkbox" checked={!!valor} onChange={(e) => alCambiar(e.target.checked || undefined)} />
      Ocultar en la versión publicada
    </label>
  );
}

function limpiar(obj) {
  const out = { ...obj };
  for (const k of Object.keys(out)) if (out[k] === undefined || out[k] === '') delete out[k];
  return out;
}

const nombreNodo = (n) => `${(n.etiqueta || n.tipo).split('\n')[0]} · ${n.id}`;

function SelectorNodo({ datos, valor, alCambiar }) {
  const lista = [...datos.nodos].sort((a, b) => nombreNodo(a).localeCompare(nombreNodo(b)));
  return (
    <select value={valor} onChange={(e) => alCambiar(e.target.value)}>
      {lista.map((n) => <option key={n.id} value={n.id}>{nombreNodo(n)}</option>)}
    </select>
  );
}

function SelectorTipo({ valor, alCambiar }) {
  return (
    <select value={valor} onChange={(e) => alCambiar(e.target.value)}>
      {Object.entries(NOMBRE_TIPO_ARISTA).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
    </select>
  );
}

// Punto del lado por el que sale o llega la flecha: 0 % es el extremo izquierdo o superior; vacío = automático.
function PosicionLado({ valor, alCambiar }) {
  return (
    <input
      type="number" min="0" max="100" step="5" placeholder="Automático"
      value={valor === undefined ? '' : Math.round(valor * 100)}
      onChange={(e) => alCambiar(e.target.value === '' ? undefined : Math.min(100, Math.max(0, Number(e.target.value))) / 100)}
    />
  );
}

const CON_COLOR = new Set(['grupo', 'estado', 'componente', 'artefacto', 'rectangulo', 'cilindro', 'clase', 'accion', 'participante']);

// Color del elemento: automático (el de su módulo según la trazabilidad), uno de la paleta de AG-N2,
// gris para actores y equipo, sin color o uno libre.
function SelectorColor({ el, alCambiar }) {
  const modulos = modulosDe(el);
  const auto = colorDe({ ...el, color: undefined });
  const muestras = [...PALETA_MODULOS.map((g) => [g.color, `${g.modulos.join(', ')} · ${g.nombre}`]), [GRIS, 'Gris · actores y equipo']];
  return (
    <div className="campo">
      <span>Color</span>
      <div className="muestras">
        <button className={`muestra auto ${!el.color ? 'activa' : ''}`} style={{ background: auto || '#fff' }} onClick={() => alCambiar(undefined)}
          title={auto ? `Automático: color de ${modulos[0]}` : modulos.length > 2 ? 'Automático: toca más de dos módulos, queda sin color' : 'Automático: sin módulo en su trazabilidad'}>A</button>
        {muestras.map(([c, t]) => (
          <button key={c} className={`muestra ${el.color?.toLowerCase() === c.toLowerCase() ? 'activa' : ''}`} style={{ background: c }} title={t} onClick={() => alCambiar(c)} />
        ))}
        <button className={`muestra ninguno ${el.color === 'ninguno' ? 'activa' : ''}`} title="Sin color" onClick={() => alCambiar('ninguno')}>∅</button>
        <input type="color" title="Otro color" value={/^#[0-9a-f]{6}$/i.test(el.color || '') ? el.color : auto || '#ffffff'} onChange={(e) => alCambiar(e.target.value)} />
      </div>
      <small>{!el.color ? (auto ? `Automático: hereda el color de ${modulos.slice(0, 2).join(' y ')}.` : 'Automático: sin color.') : 'Color fijado a mano; «A» vuelve al automático.'}</small>
    </div>
  );
}

function idLibre(lista, base) {
  if (!lista.some((x) => x.id === base)) return base;
  let k = 2;
  while (lista.some((x) => x.id === `${base}-${k}`)) k += 1;
  return `${base}-${k}`;
}

// Copia el elemento junto a sí mismo (mismo contenedor) y lo deja seleccionado.
// Con «Duplicar con sus relaciones» la copia recibe también las relaciones del original.
function duplicar(datos, n, conRelaciones, cambiarDatos, alSeleccionar) {
  const nuevoId = idLibre(datos.nodos, n.id.replace(/-\d+$/, ''));
  cambiarDatos((d) => {
    const copia = { ...structuredClone(n), id: nuevoId, pos: { x: (n.pos?.x ?? 0) + 40, y: (n.pos?.y ?? 0) + 40 } };
    let aristas = d.aristas;
    if (conRelaciones) {
      const nuevas = [];
      for (const a of d.aristas) {
        if (a.origen !== n.id && a.destino !== n.id) continue;
        const id = idLibre([...aristas, ...nuevas], `${a.id}-copia`);
        nuevas.push({ ...structuredClone(a), id, origen: a.origen === n.id ? nuevoId : a.origen, destino: a.destino === n.id ? nuevoId : a.destino, etqDesp: undefined });
      }
      aristas = [...aristas, ...nuevas];
    }
    return { ...d, nodos: [...d.nodos, copia], aristas };
  });
  alSeleccionar?.({ tipo: 'nodo', id: nuevoId });
}

function NuevaRelacion({ datos, n, cambiarDatos, alSeleccionar }) {
  const [tipo, setTipo] = useState(datos.tipo === 'actividad' ? 'flujo' : 'dependencia');
  const [destino, setDestino] = useState(datos.nodos.find((x) => x.id !== n.id)?.id);
  const agregar = () => {
    const id = idLibre(datos.aristas, `r${datos.aristas.length + 1}`);
    cambiarDatos((d) => ({ ...d, aristas: [...d.aristas, { id, origen: n.id, destino, tipo }] }));
    alSeleccionar?.({ tipo: 'arista', id });
  };
  return (
    <fieldset className="nueva-relacion">
      <legend>Nueva relación desde este elemento</legend>
      <Campo etiqueta="Tipo"><SelectorTipo valor={tipo} alCambiar={setTipo} /></Campo>
      <Campo etiqueta="Hasta"><SelectorNodo datos={datos} valor={destino} alCambiar={setDestino} /></Campo>
      <button onClick={agregar} disabled={!destino}>Agregar relación</button>
    </fieldset>
  );
}

function EditorGrafo({ datos, seleccion, cambiarDatos, alSeleccionar }) {
  if (seleccion.tipo === 'carril') {
    const id = seleccion.id.replace('carril:', '');
    const c = datos.carriles.find((x) => x.id === id);
    const cambiar = (campos) => cambiarDatos((d) => ({ ...d, carriles: d.carriles.map((x) => (x.id === id ? limpiar({ ...x, ...campos }) : x)) }));
    return (
      <>
        <h4>Carril</h4>
        <Campo etiqueta="Título"><Texto valor={c.etiqueta} alCambiar={(v) => cambiar({ etiqueta: v })} filas={1} /></Campo>
      </>
    );
  }
  if (seleccion.tipo === 'arista') {
    const a = datos.aristas.find((x) => x.id === seleccion.id);
    if (!a) return null;
    const cambiar = (campos) => cambiarDatos((d) => ({ ...d, aristas: d.aristas.map((x) => (x.id === a.id ? limpiar({ ...x, ...campos }) : x)) }));
    return (
      <>
        <h4>Relación ({a.tipo})</h4>
        <Campo etiqueta="Tipo"><SelectorTipo valor={a.tipo} alCambiar={(v) => cambiar({ tipo: v })} /></Campo>
        <div className="fila2">
          <Campo etiqueta="Desde"><SelectorNodo datos={datos} valor={a.origen} alCambiar={(v) => cambiar({ origen: v, ladoOrigen: undefined })} /></Campo>
          <Campo etiqueta="Hasta"><SelectorNodo datos={datos} valor={a.destino} alCambiar={(v) => cambiar({ destino: v, ladoDestino: undefined })} /></Campo>
        </div>
        <button className="enlace" onClick={() => cambiar({ origen: a.destino, destino: a.origen, ladoOrigen: a.ladoDestino, ladoDestino: a.ladoOrigen, etqOrigen: a.etqDestino, etqDestino: a.etqOrigen })}>Invertir el sentido</button>
        <Campo etiqueta="Etiqueta"><Texto valor={a.etiqueta} alCambiar={(v) => cambiar({ etiqueta: v })} /></Campo>
        <Campo etiqueta="Referencia (capa Referencias)"><input value={a.referencia ?? ''} onChange={(e) => cambiar({ referencia: e.target.value })} /></Campo>
        {a.etqDesp && <button className="enlace" onClick={() => cambiar({ etqDesp: undefined })}>Devolver la etiqueta a su sitio</button>}
        {!['flujo', 'nota', 'transicion'].includes(a.tipo) && (
          <div className="fila2">
            <Campo etiqueta="Mult. origen"><input value={a.etqOrigen ?? ''} onChange={(e) => cambiar({ etqOrigen: e.target.value })} /></Campo>
            <Campo etiqueta="Mult. destino"><input value={a.etqDestino ?? ''} onChange={(e) => cambiar({ etqDestino: e.target.value })} /></Campo>
          </div>
        )}
        <Campo etiqueta="Trazado">
          <select value={a.ruta || (a.tipo === 'nota' ? 'recta' : 'ortogonal')} onChange={(e) => cambiar({ ruta: e.target.value })}>
            {RUTAS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </Campo>
        <div className="fila2">
          <Campo etiqueta="Sale por">
            <select value={a.ladoOrigen || 'auto'} onChange={(e) => cambiar({ ladoOrigen: e.target.value === 'auto' ? undefined : e.target.value })}>
              {LADOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Llega por">
            <select value={a.ladoDestino || 'auto'} onChange={(e) => cambiar({ ladoDestino: e.target.value === 'auto' ? undefined : e.target.value })}>
              {LADOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </Campo>
        </div>
        <div className="fila2">
          <Campo etiqueta="Punto de salida (%)"><PosicionLado valor={a.posOrigen} alCambiar={(v) => cambiar({ posOrigen: v })} /></Campo>
          <Campo etiqueta="Punto de llegada (%)"><PosicionLado valor={a.posDestino} alCambiar={(v) => cambiar({ posDestino: v })} /></Campo>
        </div>
        <Capa valor={a.capa} alCambiar={(v) => cambiar({ capa: v })} />
        <Oculto valor={a.oculto} alCambiar={(v) => cambiar({ oculto: v })} />
        <div className="acciones-elemento">
          <button className="peligro" onClick={() => {
            if (!window.confirm('¿Eliminar esta relación del diagrama?')) return;
            cambiarDatos((d) => ({ ...d, aristas: d.aristas.filter((x) => x.id !== a.id) }));
            alSeleccionar?.(null);
          }}>Eliminar relación</button>
        </div>
      </>
    );
  }
  const n = datos.nodos.find((x) => x.id === seleccion.id);
  if (!n) return null;
  const cambiar = (campos) => cambiarDatos((d) => ({ ...d, nodos: d.nodos.map((x) => (x.id === n.id ? limpiar({ ...x, ...campos }) : x)) }));
  const conTexto = !['inicio', 'fin', 'union', 'barra'].includes(n.tipo) && !n.partes;
  const conDescripcion = ['estado', 'componente', 'artefacto', 'rectangulo', 'cilindro', 'grupo', 'actor', 'clase'].includes(n.tipo);
  return (
    <>
      <h4>{n.tipo === 'clase' ? 'Clase' : n.tipo === 'grupo' ? 'Agrupación' : n.tipo[0].toUpperCase() + n.tipo.slice(1)}</h4>
      {conTexto && <Campo etiqueta="Texto"><Texto valor={n.etiqueta} alCambiar={(v) => cambiar({ etiqueta: v })} filas={n.tipo === 'nota' ? 5 : 2} /></Campo>}
      {conDescripcion && (
        <Campo etiqueta="Descripción"><Texto valor={n.descripcion} alCambiar={(v) => cambiar({ descripcion: v })} /></Campo>
      )}
      {n.partes?.map((pt, i) => {
        const cambiarParte = (campos) => cambiar({ partes: n.partes.map((x, j) => (j === i ? limpiar({ ...x, ...campos }) : x)) });
        return (
          <fieldset key={i} className="seccion">
            <legend>Parte {i + 1}</legend>
            <Texto valor={pt.texto} alCambiar={(v) => cambiarParte({ texto: v })} filas={Math.min(8, pt.texto.split('\n').length + 1)} />
            <Capa valor={pt.capa} alCambiar={(v) => cambiarParte({ capa: v })} />
            <Oculto valor={pt.oculto} alCambiar={(v) => cambiarParte({ oculto: v })} />
          </fieldset>
        );
      })}
      {conTexto && (
        <Campo etiqueta="Referencia (capa Referencias)"><input value={n.referencia ?? ''} onChange={(e) => cambiar({ referencia: e.target.value })} /></Campo>
      )}
      {['clase', 'grupo', 'componente', 'artefacto', 'rectangulo'].includes(n.tipo) && (
        <Campo etiqueta="Estereotipo"><input value={n.estereotipo ?? ''} onChange={(e) => cambiar({ estereotipo: e.target.value })} /></Campo>
      )}
      {['accion', 'componente', 'rectangulo', 'artefacto'].includes(n.tipo) && (
        <Campo etiqueta="Detalle (capa Detalle técnico)"><input value={n.detalle ?? ''} onChange={(e) => cambiar({ detalle: e.target.value })} /></Campo>
      )}
      {n.secciones?.map((s, i) => {
        const cambiarSec = (campos) => cambiar({ secciones: n.secciones.map((x, j) => (j === i ? limpiar({ ...x, ...campos }) : x)) });
        return (
          <fieldset key={i} className="seccion">
            <legend>Compartimento {i + 1}</legend>
            <Texto valor={s.lineas.join('\n')} alCambiar={(v) => cambiarSec({ lineas: v.split('\n') })} filas={Math.min(8, s.lineas.length + 1)} />
            <Capa valor={s.capa} alCambiar={(v) => cambiarSec({ capa: v })} />
            <Oculto valor={s.oculto} alCambiar={(v) => cambiarSec({ oculto: v })} />
          </fieldset>
        );
      })}
      {CON_COLOR.has(n.tipo) && <SelectorColor el={n} alCambiar={(v) => cambiar({ color: v })} />}
      {n.tipo !== 'grupo' && <Capa valor={n.capa} alCambiar={(v) => cambiar({ capa: v })} />}
      <Oculto valor={n.oculto} alCambiar={(v) => cambiar({ oculto: v })} />
      <div className="acciones-elemento">
        <button onClick={() => duplicar(datos, n, false, cambiarDatos, alSeleccionar)} title="Copia el elemento sin relaciones">Duplicar</button>
        <button onClick={() => duplicar(datos, n, true, cambiarDatos, alSeleccionar)} title="Copia el elemento y también sus relaciones">Duplicar con sus relaciones</button>
        <button className="peligro" onClick={() => {
          if (datos.nodos.some((x) => x.padre === n.id)) { window.alert('Primero saca o elimina los elementos que contiene.'); return; }
          const rel = datos.aristas.filter((a) => a.origen === n.id || a.destino === n.id).length;
          if (!window.confirm(`¿Eliminar este elemento${rel ? ` y sus ${rel} relaciones` : ''}?`)) return;
          cambiarDatos((d) => ({ ...d, nodos: d.nodos.filter((x) => x.id !== n.id), aristas: d.aristas.filter((a) => a.origen !== n.id && a.destino !== n.id) }));
          alSeleccionar?.(null);
        }}>Eliminar</button>
      </div>
      {n.tipo !== 'grupo' && <NuevaRelacion key={n.id} datos={datos} n={n} cambiarDatos={cambiarDatos} alSeleccionar={alSeleccionar} />}
    </>
  );
}

function EditorSecuencia({ datos, seleccion, cambiarDatos }) {
  const p = datos.participantes.find((x) => x.id === seleccion.id);
  if (p) {
    const cambiar = (campos) => cambiarDatos((d) => ({ ...d, participantes: d.participantes.map((x) => (x.id === p.id ? { ...x, ...campos } : x)) }));
    return (
      <>
        <h4>Participante</h4>
        <Campo etiqueta="Nombre"><input value={p.etiqueta} onChange={(e) => cambiar({ etiqueta: e.target.value })} /></Campo>
        {p.tipo !== 'actor' && <SelectorColor el={p} alCambiar={(v) => cambiar({ color: v })} />}
      </>
    );
  }
  const el = buscarElementoSecuencia(datos.elementos, seleccion.id);
  if (!el) return null;
  const cambiar = (campos) => cambiarDatos((d) => ({ ...d, elementos: cambiarElementoSecuencia(d.elementos, el.id, campos) }));
  return (
    <>
      <h4>{el.tipo === 'mensaje' ? 'Mensaje' : el.tipo === 'fragmento' ? `Fragmento ${el.clase}` : 'Nota'}</h4>
      {el.tipo !== 'fragmento' && <Campo etiqueta="Texto"><Texto valor={el.etiqueta} alCambiar={(v) => cambiar({ etiqueta: v })} filas={el.tipo === 'nota' ? 4 : 2} /></Campo>}
      {el.tipo === 'mensaje' && (
        <Campo etiqueta="Texto literal (capa Detalle técnico)"><Texto valor={el.literal} alCambiar={(v) => cambiar({ literal: v || undefined })} /></Campo>
      )}
      {el.tipo === 'fragmento' && el.operandos.map((op, i) => (
        <Campo key={i} etiqueta={`Guarda ${i + 1}`}>
          <input value={op.guarda} onChange={(e) => cambiar({ operandos: el.operandos.map((o, j) => (j === i ? { ...o, guarda: e.target.value } : o)) })} />
        </Campo>
      ))}
      <Capa valor={el.capa} alCambiar={(v) => cambiar({ capa: v })} />
      <Oculto valor={el.oculto} alCambiar={(v) => cambiar({ oculto: v })} />
    </>
  );
}

export default function PanelEdicion({
  datos, seleccion, alCambiarDatos, alSeleccionar, capas, sucio, estadoGuardado, guardar, descargar, reorganizar, descartar,
}) {
  const cambiarDatos = (f) => alCambiarDatos(f, true);
  const capasDistintas = Object.keys(CAPAS).some((k) => !!capas[k] !== !!datos.capas?.[k]);
  return (
    <div className="edicion">
      <div className="acciones">
        <button className="primario" onClick={guardar} disabled={!sucio}>Guardar</button>
        <button onClick={descargar}>Descargar JSON</button>
        <button onClick={descartar} disabled={!sucio}>Descartar cambios</button>
      </div>
      <p className={`estado ${sucio ? 'sucio' : ''}`}>{estadoGuardado || (sucio ? 'Hay cambios sin guardar.' : 'Sin cambios pendientes.')}</p>
      {capasDistintas && (
        <button className="enlace" onClick={() => cambiarDatos((d) => ({ ...d, capas: { ...capas } }))}>
          Usar las capas activas como vista inicial del profesor
        </button>
      )}
      <hr />
      {seleccion ? (
        datos.tipo === 'secuencia'
          ? <EditorSecuencia datos={datos} seleccion={seleccion} cambiarDatos={cambiarDatos} />
          : <EditorGrafo datos={datos} seleccion={seleccion} cambiarDatos={cambiarDatos} alSeleccionar={alSeleccionar} />
      ) : (
        <div className="ayuda">
          <p>Haz clic en un elemento para editarlo.</p>
          <ul>
            <li>Arrastra los nodos para acomodarlos; los grupos y carriles se redimensionan desde sus bordes al seleccionarlos.</li>
            <li><kbd>Shift</kbd> + arrastrar selecciona varios; <kbd>Ctrl</kbd> + clic añade a la selección.</li>
            <li>«Ocultar en la versión publicada» quita el elemento del sitio del profesor sin borrarlo.</li>
            <li>La capa decide qué interruptor lo muestra (Notas, Referencias, Detalle técnico).</li>
            <li>Para crear una relación, arrastra el punto morado del borde derecho de un elemento y suéltalo sobre otro.</li>
            <li>Al seleccionar un elemento puedes duplicarlo, con o sin sus relaciones, o eliminarlo. Al seleccionar una relación puedes cambiar su tipo y sus extremos.</li>
          </ul>
          {datos.tipo !== 'secuencia' && (
            <button onClick={reorganizar}>Reorganizar automáticamente</button>
          )}
        </div>
      )}
    </div>
  );
}
