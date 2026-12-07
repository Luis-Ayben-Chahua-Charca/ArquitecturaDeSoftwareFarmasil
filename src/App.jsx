import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CAPAS, CATALOGO, REPOSITORIO } from './catalogo.js';
import { EDICION } from './visor/comun.js';
import VisorGrafo from './visor/VisorGrafo.jsx';
import VisorSecuencia from './visor/VisorSecuencia.jsx';
import VisorTabla from './visor/VisorTabla.jsx';
import VisorImagen from './visor/VisorImagen.jsx';
import PanelLateral from './PanelLateral.jsx';
import { EXPO, ORDEN_EXPOSICION } from './expo.js';
import { exportarPng } from './exportar.js';

function codigoDeRuta() {
  const c = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''));
  return CATALOGO.some((d) => d.codigo === c && d.listo) ? c : CATALOGO.find((d) => d.listo).codigo;
}

function Menu({ actual, filtro, setFiltro, alElegir, expo }) {
  const f = filtro.trim().toLowerCase();
  const lista = CATALOGO.filter((d) => !f || `${d.codigo} ${d.titulo} ${d.entregable}`.toLowerCase().includes(f));
  const grupos = [];
  for (const d of lista) {
    let g = grupos.find((x) => x.nombre === d.entregable);
    if (!g) grupos.push((g = { nombre: d.entregable, items: [] }));
    g.items.push(d);
  }
  return (
    <nav className="menu" aria-label="Diagramas">
      <input className="buscar" type="search" placeholder="Buscar por código o nombre" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
      {grupos.map((g) => (
        <div key={g.nombre} className="menu-grupo">
          <div className="menu-titulo">{g.nombre}</div>
          {g.items.map((d) => (
            <button
              key={d.codigo}
              className={`menu-item ${d.codigo === actual ? 'activo' : ''}`}
              disabled={!d.listo}
              onClick={() => alElegir(d.codigo)}
              title={d.listo ? d.titulo : 'En preparación'}
            >
              {expo && <span className="orden-expo" title="Orden en la exposición">{ORDEN_EXPOSICION.indexOf(d.codigo) + 1}</span>}
              <span className="codigo">{d.codigo}</span>
              <span className="titulo">{d.titulo}</span>
              {!d.listo && <span className="pronto">en preparación</span>}
            </button>
          ))}
        </div>
      ))}
      {grupos.length === 0 && <p className="vacio">Sin resultados.</p>}
    </nav>
  );
}

export default function App() {
  const [codigo, setCodigo] = useState(codigoDeRuta);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [capas, setCapas] = useState({});
  const [seleccion, setSeleccion] = useState(null);
  const [sucio, setSucio] = useState(false);
  const [estadoGuardado, setEstadoGuardado] = useState('');
  const [reorganizar, setReorganizar] = useState(0);
  const [recarga, setRecarga] = useState(0);
  const [filtro, setFiltro] = useState('');
  const [pestana, setPestana] = useState(EDICION ? 'edicion' : 'diagrama');
  const [panelAbierto, setPanelAbierto] = useState(() => window.innerWidth > 900);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [expo, setExpo] = useState(() => !!EXPO && new URLSearchParams(window.location.search).has('expo'));
  const lienzo = useRef(null);

  useEffect(() => {
    const alCambiarRuta = () => setCodigo(codigoDeRuta());
    window.addEventListener('hashchange', alCambiarRuta);
    return () => window.removeEventListener('hashchange', alCambiarRuta);
  }, []);

  useEffect(() => {
    let vivo = true;
    setDatos(null);
    setError(null);
    setSeleccion(null);
    setSucio(false);
    setEstadoGuardado('');
    fetch(`./diagramas/${codigo}.json`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        if (!vivo) return;
        setDatos(d);
        setCapas({ ...d.capas });
      })
      .catch((e) => vivo && setError(String(e.message || e)));
    return () => { vivo = false; };
  }, [codigo, recarga]);

  // Avisar antes de salir con cambios sin guardar.
  useEffect(() => {
    if (!sucio) return undefined;
    const aviso = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [sucio]);

  const alCambiarDatos = useCallback((f, marcar) => {
    setDatos((d) => (d ? f(d) : d));
    if (marcar && EDICION) { setSucio(true); setEstadoGuardado(''); }
  }, []);

  const alSeleccionar = useCallback((s) => {
    setSeleccion(s);
    if (s && !EDICION) setPestana('elemento');
    // En escritorio el panel se abre solo al elegir un elemento; en móvil taparía el diagrama.
    if (s && window.innerWidth > 900) setPanelAbierto(true);
  }, []);

  const elegir = (c) => {
    if (sucio && !window.confirm('Hay cambios sin guardar en este diagrama. ¿Salir sin guardar?')) return;
    window.location.hash = `/${c}`;
    setMenuAbierto(false);
  };

  const guardar = async () => {
    setEstadoGuardado('Guardando…');
    try {
      const r = await fetch(`/__guardar/${datos.codigo}`, { method: 'POST', body: JSON.stringify(datos) });
      if (!r.ok) throw new Error(await r.text());
      setSucio(false);
      setEstadoGuardado(`Guardado en public/diagramas/${datos.codigo}.json`);
    } catch (e) {
      setEstadoGuardado(`No se pudo guardar: ${e.message}`);
    }
  };

  const descargar = () => {
    const blob = new Blob([JSON.stringify(datos, null, 2) + '\n'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${datos.codigo}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const [exportando, setExportando] = useState(false);
  const exportar = async () => {
    if (!lienzo.current || exportando) return;
    setExportando(true);
    try {
      await exportarPng(lienzo.current, codigo);
    } catch (e) {
      console.error(e);
      window.alert(`No se pudo exportar ${codigo}: ${e.message || e}`);
    } finally {
      setExportando(false);
    }
  };

  const pantallaCompleta = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else lienzo.current?.requestFullscreen?.();
  };

  // Recorrido «Exposición»: ?expo en la dirección, para que sobreviva a una recarga.
  const alternarExpo = () => {
    const url = new URL(window.location.href);
    if (expo) url.searchParams.delete('expo'); else url.searchParams.set('expo', '');
    window.history.replaceState(null, '', url.toString().replace('expo=', 'expo'));
    setExpo(!expo);
    if (!expo) { setPestana('diagrama'); setPanelAbierto(window.innerWidth > 900); }
  };
  const posExpo = ORDEN_EXPOSICION.indexOf(codigo);
  const irExpo = (paso) => {
    const c = ORDEN_EXPOSICION[posExpo + paso];
    if (c) { elegir(c); setPestana('diagrama'); }
  };
  const irExpoRef = useRef(irExpo);
  irExpoRef.current = irExpo;
  // Flechas, Av Pág y Re Pág (lo que envían los presentadores inalámbricos) avanzan o retroceden.
  useEffect(() => {
    if (!expo) return undefined;
    const tecla = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
      const paso = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (paso) { e.preventDefault(); irExpoRef.current(paso); }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [expo]);

  const entrada = useMemo(() => CATALOGO.find((d) => d.codigo === codigo), [codigo]);
  const Visor = { secuencia: VisorSecuencia, tabla: VisorTabla, imagen: VisorImagen }[datos?.tipo] || VisorGrafo;

  return (
    <div className={`app ${panelAbierto ? 'con-panel' : ''} ${menuAbierto ? 'menu-abierto' : ''}`}>
      <header className="cabecera">
        <button className="solo-movil icono" onClick={() => setMenuAbierto((v) => !v)} aria-label="Menú de diagramas">☰</button>
        <div className="marca">
          <span className="logo" aria-hidden="true" />
          <span><strong>FARMASIL_APP</strong> <span className="sub">Arquitectura final</span></span>
        </div>
        <nav className="enlaces">
          <a href={`${REPOSITORIO}/tree/main/docs/requisitos`} target="_blank" rel="noreferrer">Requisitos y trazabilidad</a>
          <a href={REPOSITORIO} target="_blank" rel="noreferrer">Repositorio</a>
        </nav>
        {EXPO && <button className={`boton-expo ${expo ? 'activo' : ''}`} onClick={alternarExpo} aria-pressed={expo} title="Recorrer los diagramas por orden de importancia">
          {expo ? 'Salir de la exposición' : 'Exposición'}
        </button>}
        {EDICION && <span className="modo-edicion">Modo edición (local)</span>}
      </header>

      <Menu actual={codigo} filtro={filtro} setFiltro={setFiltro} alElegir={elegir} expo={expo} />

      <main className="principal">
        <div className="barra-diagrama">
          <div className="titulo-diagrama">
            <span className="chip">{codigo}</span>
            <h1>{entrada?.titulo}</h1>
            <span className="entregable">{entrada?.entregable}</span>
          </div>
          <div className="controles">
            {Object.entries(CAPAS).filter(([k]) => !datos || k in datos.capas).map(([k, c]) => (
              <label key={k} className={`interruptor ${capas[k] ? 'on' : ''}`} title={c.ayuda}>
                <input type="checkbox" checked={!!capas[k]} onChange={(e) => setCapas((v) => ({ ...v, [k]: e.target.checked }))} />
                {c.nombre}
              </label>
            ))}
            <button className="exportar" onClick={exportar} disabled={!datos || exportando} title="Descargar el diagrama completo como imagen PNG, con las capas encendidas">
              {exportando ? 'Exportando…' : 'PNG'}
            </button>
            <button className="icono" onClick={pantallaCompleta} title="Pantalla completa" aria-label="Pantalla completa">⛶</button>
            <button className={`icono ${panelAbierto ? 'activo' : ''}`} onClick={() => setPanelAbierto((v) => !v)} title="Panel de información" aria-label="Panel de información">ⓘ</button>
          </div>
        </div>
        {EXPO && expo && (
          <div className="barra-expo">
            <button onClick={() => irExpo(-1)} disabled={posExpo <= 0}>
              ← {posExpo > 0 ? ORDEN_EXPOSICION[posExpo - 1] : 'Anterior'}
            </button>
            <span className="paso-expo">Exposición · <b>{posExpo + 1}</b> de {ORDEN_EXPOSICION.length}</span>
            <button onClick={() => irExpo(1)} disabled={posExpo >= ORDEN_EXPOSICION.length - 1}>
              {posExpo < ORDEN_EXPOSICION.length - 1 ? ORDEN_EXPOSICION[posExpo + 1] : 'Siguiente'} →
            </button>
          </div>
        )}
        <div className="lienzo" ref={lienzo}>
          {error && <div className="aviso">No se pudo cargar {codigo}: {error}</div>}
          {!error && !datos && <div className="aviso">Cargando…</div>}
          {datos && (
            <Visor
              key={`${datos.codigo}-${recarga}-${expo}-${datos.vistaSimple && capas.detalle ? 'detalle' : 'simple'}`}
              datos={datos}
              capas={capas}
              edicion={EDICION}
              seleccion={seleccion}
              alSeleccionar={alSeleccionar}
              alCambiarDatos={alCambiarDatos}
              reorganizar={reorganizar}
            />
          )}
        </div>
      </main>

      {panelAbierto && datos && (
        <PanelLateral
          datos={datos}
          seleccion={seleccion}
          edicion={EDICION}
          expo={expo}
          pestana={pestana}
          setPestana={setPestana}
          alCerrar={() => setPanelAbierto(false)}
          alCambiarDatos={alCambiarDatos}
          alSeleccionar={alSeleccionar}
          capas={capas}
          sucio={sucio}
          estadoGuardado={estadoGuardado}
          guardar={guardar}
          descargar={descargar}
          reorganizar={() => {
            if (window.confirm('Se recalcularán las posiciones de todo el diagrama. ¿Continuar?')) setReorganizar((n) => n + 1);
          }}
          descartar={() => {
            if (window.confirm('¿Descartar los cambios no guardados?')) setRecarga((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}
