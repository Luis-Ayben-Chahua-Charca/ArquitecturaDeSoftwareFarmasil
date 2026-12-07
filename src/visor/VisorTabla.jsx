import { Fragment, useState } from 'react';

// Matrices (p. ej. ACD-03): una tabla HTML con color por tipo de acceso. La capa «Referencias»
// cambia el texto de las celdas y de la leyenda por su versión con los códigos de trazabilidad.
function texto(item, capas) {
  return capas.referencias && item.textoRef ? item.textoRef : item.texto;
}

export default function VisorTabla({ datos, capas, seleccion, alSeleccionar }) {
  const [foco, setFoco] = useState(null); // { fila, col }
  const nombreClase = Object.fromEntries(datos.colores.map((c) => [c.clase, c.nombre]));
  const nombreCol = Object.fromEntries(datos.columnas.map((c) => [c.clave, c.nombre]));
  return (
    <div className="tabla-lienzo">
      <div className="tabla-hoja">
        <div className="tabla-desplazable">
          <table className="matriz" onMouseLeave={() => setFoco(null)}>
            <thead>
              <tr>
                <th className="esquina">Módulo \ tabla</th>
                {datos.columnas.map((c) => (
                  <th key={c.clave} title={c.nombre} className={foco?.col === c.clave ? 'foco' : ''}>{c.clave}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {datos.filas.map((f) => (
                <tr key={f.modulo} className={`${f.sub ? 'sub' : ''} ${foco?.fila === f.modulo ? 'foco' : ''} ${seleccion?.tipo === 'fila' && seleccion.id === f.modulo ? 'sel' : ''}`}>
                  <th scope="row" className="fila-sel" title="Ver trazabilidad del módulo" onClick={() => alSeleccionar?.({ tipo: 'fila', id: f.modulo })}>
                    {f.sub ? <span className="mod-sub">{f.modulo}</span> : <b>{f.modulo}</b>} {f.nombre}
                  </th>
                  {datos.columnas.map((c) => {
                    const celda = f.celdas[c.clave];
                    return (
                      <td
                        key={c.clave}
                        className={`${celda ? `c-${celda.clase}` : ''} ${foco?.col === c.clave || foco?.fila === f.modulo ? 'cruce' : ''}`}
                        title={celda ? `${f.modulo} → ${nombreCol[c.clave]}: ${texto(celda, capas)} (${nombreClase[celda.clase]})` : `${f.modulo} → ${nombreCol[c.clave]}: sin acceso`}
                        onMouseEnter={() => setFoco({ fila: f.modulo, col: c.clave })}
                      >
                        {celda ? texto(celda, capas) : ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="tabla-pie">
          <table className="leyenda-tabla">
            <thead><tr><th>Color</th><th>Significado</th></tr></thead>
            <tbody>
              {datos.colores.map((c) => (
                <tr key={c.clase}>
                  <td className={`c-${c.clase}`}>{texto({ texto: c.muestra, textoRef: c.muestraRef }, capas)}</td>
                  <td>{texto(c, capas)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="leyenda-tabla claves">
            <thead><tr>{[0, 1, 2].map((i) => <th key={i} colSpan={2}>Clave · Tabla o vista</th>)}</tr></thead>
            <tbody>
              {Array.from({ length: Math.ceil(datos.columnas.length / 3) }, (_, r) => (
                <tr key={r}>
                  {datos.columnas.slice(r * 3, r * 3 + 3).map((c) => (
                    <Fragment key={c.clave}>
                      <td><b>{c.clave}</b></td>
                      <td><code>{c.nombre}</code></td>
                    </Fragment>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {capas.notas && (
          <ul className="tabla-notas">
            {datos.notas.filter((n) => !n.capa || capas[n.capa]).map((n, i) => <li key={i}>{texto(n, capas)}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}
