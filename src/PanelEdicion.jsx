import { CAPAS } from './catalogo.js';
import { buscarElementoSecuencia, cambiarElementoSecuencia } from './visor/comun.js';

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

function EditorGrafo({ datos, seleccion, cambiarDatos }) {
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
        <Capa valor={a.capa} alCambiar={(v) => cambiar({ capa: v })} />
        <Oculto valor={a.oculto} alCambiar={(v) => cambiar({ oculto: v })} />
      </>
    );
  }
  const n = datos.nodos.find((x) => x.id === seleccion.id);
  if (!n) return null;
  const cambiar = (campos) => cambiarDatos((d) => ({ ...d, nodos: d.nodos.map((x) => (x.id === n.id ? limpiar({ ...x, ...campos }) : x)) }));
  const conTexto = !['inicio', 'fin', 'union', 'barra'].includes(n.tipo) && !n.partes;
  const conDescripcion = ['estado', 'componente', 'artefacto', 'rectangulo', 'cilindro', 'grupo', 'actor'].includes(n.tipo);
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
      {n.tipo !== 'grupo' && <Capa valor={n.capa} alCambiar={(v) => cambiar({ capa: v })} />}
      <Oculto valor={n.oculto} alCambiar={(v) => cambiar({ oculto: v })} />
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
  datos, seleccion, alCambiarDatos, capas, sucio, estadoGuardado, guardar, descargar, reorganizar, descartar,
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
          : <EditorGrafo datos={datos} seleccion={seleccion} cambiarDatos={cambiarDatos} />
      ) : (
        <div className="ayuda">
          <p>Haz clic en un elemento para editarlo.</p>
          <ul>
            <li>Arrastra los nodos para acomodarlos; los grupos y carriles se redimensionan desde sus bordes al seleccionarlos.</li>
            <li><kbd>Shift</kbd> + arrastrar selecciona varios; <kbd>Ctrl</kbd> + clic añade a la selección.</li>
            <li>«Ocultar en la versión publicada» quita el elemento del sitio del profesor sin borrarlo.</li>
            <li>La capa decide qué interruptor lo muestra (Notas, Referencias, Detalle técnico).</li>
          </ul>
          {datos.tipo !== 'secuencia' && (
            <button onClick={reorganizar}>Reorganizar automáticamente</button>
          )}
        </div>
      )}
    </div>
  );
}
