import { useEffect, useState } from 'react';
import { NOMBRE_TIPO_ARISTA, NOMBRE_TIPO_NODO, buscarElementoSecuencia } from './visor/comun.js';
import PanelEdicion from './PanelEdicion.jsx';

function DetalleElemento({ datos, seleccion }) {
  if (!seleccion) {
    return <p className="vacio">Haz clic en un elemento del diagrama para ver su detalle.</p>;
  }
  if (datos.tipo === 'secuencia') {
    const p = datos.participantes.find((x) => x.id === seleccion.id);
    if (p) return <><h4>{p.etiqueta}</h4><p className="meta">Participante ({p.tipo})</p></>;
    const el = buscarElementoSecuencia(datos.elementos, seleccion.id);
    if (!el) return null;
    if (el.tipo === 'mensaje') {
      const nombre = (id) => datos.participantes.find((x) => x.id === id)?.etiqueta;
      return (
        <>
          <h4>{el.etiqueta}</h4>
          <p className="meta">{el.respuesta ? 'Respuesta' : 'Mensaje'}: {nombre(el.de)} → {nombre(el.a)}</p>
          {el.literal && (<><h5>Texto literal en la fuente</h5><pre className="literal">{el.literal}</pre></>)}
        </>
      );
    }
    if (el.tipo === 'fragmento') {
      return (
        <>
          <h4>Fragmento {el.clase}</h4>
          <ul>{el.operandos.map((op, i) => <li key={i}>[{op.guarda}]</li>)}</ul>
        </>
      );
    }
    return <><h4>Nota</h4><p className="pre">{el.etiqueta}</p></>;
  }

  if (seleccion.tipo === 'carril') {
    const c = datos.carriles.find((x) => `carril:${x.id}` === seleccion.id);
    return <><h4>{c?.etiqueta}</h4><p className="meta">Partición (carril)</p></>;
  }
  if (seleccion.tipo === 'arista') {
    const a = datos.aristas.find((x) => x.id === seleccion.id);
    if (!a) return null;
    const nombre = (id) => datos.nodos.find((n) => n.id === id)?.etiqueta?.split('\n')[0] || id;
    return (
      <>
        <h4>{NOMBRE_TIPO_ARISTA[a.tipo] || a.tipo}</h4>
        <p className="meta">{nombre(a.origen)} → {nombre(a.destino)}</p>
        {a.etiqueta && <p className="pre">{a.etiqueta}</p>}
        {a.referencia && <p className="meta">Referencias: {a.referencia}</p>}
        {(a.etqOrigen || a.etqDestino) && <p className="meta">Multiplicidad: {a.etqOrigen || '—'} a {a.etqDestino || '—'}</p>}
      </>
    );
  }
  const n = datos.nodos.find((x) => x.id === seleccion.id);
  if (!n) return null;
  const relaciones = datos.aristas.filter((a) => (a.origen === n.id || a.destino === n.id) && a.tipo !== 'nota');
  const nombre = (id) => datos.nodos.find((m) => m.id === id)?.etiqueta?.split('\n')[0] || id;
  return (
    <>
      <h4 className={n.tipo === 'nota' ? '' : 'pre'}>{n.tipo === 'nota' ? 'Nota' : n.etiqueta || NOMBRE_TIPO_NODO[n.tipo]}</h4>
      <p className="meta">
        {n.tipo === 'clase' ? { interfaz: 'Interfaz', abstracta: 'Clase abstracta', basedatos: 'Base de datos' }[n.variante] || 'Clase' : NOMBRE_TIPO_NODO[n.tipo]}
        {n.estereotipo ? ` · «${n.estereotipo}»` : ''}
      </p>
      {n.tipo === 'nota' && !n.partes && <p className="pre">{n.etiqueta}</p>}
      {n.partes?.map((pt, i) => <p key={i} className="pre">{pt.texto}</p>)}
      {n.descripcion && <p className="pre">{n.descripcion}</p>}
      {n.referencia && <p className="meta">Referencias: {n.referencia}</p>}
      {n.detalle && <p className="meta">Detalle: <code>{n.detalle}</code></p>}
      {n.secciones?.map((s, i) => (
        <pre key={i} className="miembros">{s.lineas.join('\n')}</pre>
      ))}
      {relaciones.length > 0 && (
        <>
          <h5>Relaciones</h5>
          <ul className="relaciones">
            {relaciones.map((a) => (
              <li key={a.id}>
                {a.origen === n.id ? '→ ' : '← '}
                {nombre(a.origen === n.id ? a.destino : a.origen)}
                <span className="meta"> ({(NOMBRE_TIPO_ARISTA[a.tipo] || a.tipo).toLowerCase()}{a.etiqueta ? `: ${a.etiqueta.replace(/\n/g, ' ')}` : ''})</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

// La fuente suele ser el .puml; AG-N2 no tiene uno y muestra la matriz de la que se reconstruyó.
function Fuente({ archivo }) {
  const [texto, setTexto] = useState('Cargando…');
  useEffect(() => {
    let vivo = true;
    fetch(`./fuentes/${archivo}`, { cache: 'no-store' })
      .then((r) => (r.ok && !(r.headers.get('content-type') || '').includes('html') ? r.text() : Promise.reject(new Error(r.status))))
      .then((t) => vivo && setTexto(t))
      .catch(() => vivo && setTexto('No se encontró la fuente de este diagrama.'));
    return () => { vivo = false; };
  }, [archivo]);
  return <pre className="fuente">{texto}</pre>;
}

export default function PanelLateral({ datos, seleccion, edicion, pestana, setPestana, alCerrar, ...edicionProps }) {
  const pestanas = edicion ? ['edicion', 'diagrama', 'elemento', 'fuente'] : ['diagrama', 'elemento', 'fuente'];
  const nombres = { edicion: 'Edición', diagrama: 'Diagrama', elemento: 'Elemento', fuente: 'Fuente' };
  const activa = pestanas.includes(pestana) ? pestana : pestanas[0];
  return (
    <aside className="panel">
      <div className="pestanas" role="tablist">
        {pestanas.map((p) => (
          <button key={p} role="tab" aria-selected={activa === p} className={activa === p ? 'activa' : ''} onClick={() => setPestana(p)}>
            {nombres[p]}
          </button>
        ))}
        <button className="cerrar" onClick={alCerrar} aria-label="Cerrar panel" title="Cerrar panel">×</button>
      </div>
      <div className="panel-cuerpo">
        {activa === 'diagrama' && (
          <>
            <p className="entregable">{datos.entregable}</p>
            <h3>{datos.codigo} · {datos.titulo}</h3>
            <h5>Por qué entra</h5>
            <p>{datos.porQue}</p>
            <h5>Lo esencial</h5>
            <p>{datos.esencial}</p>
            {datos.cabecera?.length > 0 && (
              <details>
                <summary>Contexto de la fuente</summary>
                {datos.cabecera.map((l, i) => <p key={i} className="meta">{l}</p>)}
              </details>
            )}
            <p className="meta pie">Fuente: <code>{datos.fuente}</code>{datos.version && datos.version !== '—' ? ` (${datos.version})` : ''}</p>
          </>
        )}
        {activa === 'elemento' && <DetalleElemento datos={datos} seleccion={seleccion} />}
        {activa === 'fuente' && <Fuente archivo={datos.archivoFuente || `${datos.codigo}.puml`} />}
        {activa === 'edicion' && <PanelEdicion datos={datos} seleccion={seleccion} {...edicionProps} />}
      </div>
    </aside>
  );
}
