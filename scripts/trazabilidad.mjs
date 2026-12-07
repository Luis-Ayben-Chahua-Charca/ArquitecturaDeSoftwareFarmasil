// Genera src/trazabilidad.json a partir de docs/requisitos: código, nombre, archivo y línea de cada
// educción, ilación, especificación y RNF, con su cadena EDU → ILA → ESP y la fase CRUD.
// Uso: npm run trazabilidad (volver a ejecutarlo cuando se actualicen los documentos de requisitos).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = (f) => join(raiz, 'docs', 'requisitos', f);
const leer = (f) => readFileSync(docs(f), 'utf8').replace(/\r/g, '').split('\n');

const indice = {};

// Fichas en formato tabla: "| <campo código> | XXX-0000 |" seguido de "| Nombre | … |".
function fichas(archivo, campo, tipo) {
  const lineas = leer(archivo);
  lineas.forEach((l, i) => {
    const m = l.match(new RegExp(`^\\| ${campo} \\| ((?:EDU|ILA|ESP|RNF)-\\d{4}) \\|`));
    if (!m) return;
    const entrada = { tipo, archivo, linea: i + 1 };
    // La ficha termina en la primera línea que no es de tabla o donde empieza la siguiente ficha:
    // algunas van pegadas sin línea en blanco (ESP-0010 y ESP-0011).
    for (let k = i + 1; k < lineas.length && lineas[k].startsWith('|') && !lineas[k].startsWith(`| ${campo} |`); k++) {
      const c = lineas[k].match(/^\| ([^|]+?) \| (.*) \|$/);
      if (!c) continue;
      if (c[1] === 'Nombre') entrada.nombre ??= c[2];
      if (c[1] === 'Atributo de calidad') entrada.atributo ??= c[2];
    }
    indice[m[1]] = entrada;
  });
}

fichas('01-educciones.md', 'Código educción', 'EDU');
fichas('02-ilaciones.md', 'Código ilación', 'ILA');
fichas('03-especificaciones.md', 'Código especificación', 'ESP');
fichas('08-requisitos-no-funcionales.md', 'Código', 'RNF');

// Matriz extendida: módulo, EDU, ILA, fase CRUD y ESP.
for (const l of leer('04-trazabilidad.md')) {
  const m = l.match(/^\| (\d+) \| (EDU-\d{4}) \| (ILA-\d{4}) \| (\w+) \| (ESP-\d{4}) \|/);
  if (!m) continue;
  const [, , edu, ila, fase, esp] = m;
  Object.assign(indice[ila] ||= {}, { edu, esp, fase });
  Object.assign(indice[esp] ||= {}, { edu, ila, fase });
  (indice[edu].especificaciones ||= []).push(esp);
}

const faltan = Object.entries(indice).filter(([, e]) => !e.nombre || !e.linea).map(([c]) => c);
if (faltan.length) throw new Error(`Fichas incompletas: ${faltan.join(', ')}`);
writeFileSync(join(raiz, 'src', 'trazabilidad.json'), JSON.stringify(indice, null, 1) + '\n');
const cuenta = (t) => Object.values(indice).filter((e) => e.tipo === t).length;
console.log(`EDU ${cuenta('EDU')} · ILA ${cuenta('ILA')} · ESP ${cuenta('ESP')} · RNF ${cuenta('RNF')}`);
