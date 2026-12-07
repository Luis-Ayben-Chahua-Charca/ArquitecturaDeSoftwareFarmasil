import INDICE from './trazabilidad.json';
import { REPOSITORIO } from './catalogo.js';

// Trazabilidad de un elemento: los códigos que trae en "traza" más los que aparecen en sus textos
// (referencias, notas, compartimentos…). Una especificación arrastra su ilación y su educción.
const PATRON = /\b(?:EDU|ILA|ESP|RNF)-\d{4}\b/g;
const ORDEN = ['EDU', 'ILA', 'ESP', 'RNF'];
const TITULO = { EDU: 'Educción', ILA: 'Ilación', ESP: 'Especificación', RNF: 'Requisito no funcional' };
const PLURAL = { EDU: 'Educciones', ILA: 'Ilaciones', ESP: 'Especificaciones', RNF: 'Requisitos no funcionales' };

function textos(el) {
  if (!el) return [];
  return [
    el.etiqueta, el.referencia, el.descripcion, el.literal, el.texto,
    ...(el.partes || []).map((p) => p.texto),
    ...(el.secciones || []).flatMap((s) => s.lineas),
  ].filter(Boolean);
}

export function codigosDe(...elementos) {
  const s = new Set();
  for (const el of elementos) {
    if (!el) continue;
    if (typeof el === 'string') { for (const m of el.match(PATRON) || []) s.add(m); continue; }
    for (const c of el.traza || []) s.add(c);
    for (const t of textos(el)) for (const m of String(t).match(PATRON) || []) s.add(m);
  }
  return [...s];
}

function expandir(codigos) {
  const s = new Set();
  for (const c of codigos) {
    const e = INDICE[c];
    if (!e) continue;
    s.add(c);
    if (e.tipo === 'ESP' || e.tipo === 'ILA') {
      if (e.edu) s.add(e.edu);
      if (e.ila) s.add(e.ila);
      if (e.esp) s.add(e.esp);
    }
  }
  return [...s].sort();
}

export function enlaceRequisito(codigo) {
  const e = INDICE[codigo];
  return e && `${REPOSITORIO}/blob/main/docs/requisitos/${e.archivo}?plain=1#L${e.linea}`;
}

export default function Trazabilidad({ codigos, titulo = 'Trazabilidad' }) {
  const lista = expandir(codigos);
  if (!lista.length) return null;
  const grupos = ORDEN.map((t) => [t, lista.filter((c) => INDICE[c].tipo === t)]).filter(([, l]) => l.length);
  return (
    <div className="trazabilidad">
      <h5>{titulo}</h5>
      {grupos.map(([tipo, l]) => (
        <div key={tipo} className="traza-grupo">
          <div className="traza-tipo">{l.length === 1 ? TITULO[tipo] : PLURAL[tipo]}</div>
          <ul>
            {l.map((c) => {
              const e = INDICE[c];
              const detalle = tipo === 'EDU' && e.especificaciones
                ? `${e.especificaciones[0]} a ${e.especificaciones.at(-1)}`
                : tipo === 'RNF' ? e.atributo : e.fase;
              return (
                <li key={c}>
                  <a href={enlaceRequisito(c)} target="_blank" rel="noreferrer"><code>{c}</code></a> {e.nombre}
                  {detalle && <span className="meta"> · {detalle}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
