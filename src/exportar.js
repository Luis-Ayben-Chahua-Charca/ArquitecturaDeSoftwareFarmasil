import { toPng } from 'html-to-image';

const MARGEN = 40;
const LADO_MAXIMO = 12000; // los navegadores no dibujan lienzos mucho mayores

function descargar(url, nombre) {
  const a = document.createElement('a');
  a.href = url;
  a.download = `${nombre}.png`;
  a.click();
}

// Caja de todo lo dibujado en el diagrama, en coordenadas del diagrama (sin el zoom ni el desplazamiento).
function limites(vista) {
  const m = new DOMMatrixReadOnly(getComputedStyle(vista).transform);
  const base = vista.parentElement.getBoundingClientRect();
  const ox = base.left + m.e;
  const oy = base.top + m.f;
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  vista.querySelectorAll('.react-flow__node, .react-flow__edge, .react-flow__edgelabel-renderer > *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return;
    x1 = Math.min(x1, (r.left - ox) / m.a);
    y1 = Math.min(y1, (r.top - oy) / m.a);
    x2 = Math.max(x2, (r.right - ox) / m.a);
    y2 = Math.max(y2, (r.bottom - oy) / m.a);
  });
  return { x: x1 - MARGEN, y: y1 - MARGEN, w: x2 - x1 + 2 * MARGEN, h: y2 - y1 + 2 * MARGEN };
}

// html-to-image pierde el relleno y el trazo que los SVG toman de las clases CSS (SEC-01 salía en negro):
// se copian como estilo en línea mientras dura la captura y luego se restauran.
const PROPIEDADES_SVG = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'opacity',
  'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline'];

function fijarEstilosSvg(raiz) {
  const previos = [];
  raiz.querySelectorAll('svg *').forEach((el) => {
    const cs = getComputedStyle(el);
    previos.push([el, el.getAttribute('style')]);
    PROPIEDADES_SVG.forEach((p) => el.style.setProperty(p, cs.getPropertyValue(p)));
  });
  return () => previos.forEach(([el, s]) => (s === null ? el.removeAttribute('style') : el.setAttribute('style', s)));
}

// Guarda el diagrama completo como PNG, con las capas que estén encendidas.
export async function exportarPng(lienzo, nombre) {
  // Una lámina ya dibujada trae su propio PNG en alta resolución.
  const lamina = lienzo.querySelector('[data-png]');
  if (lamina) { descargar(lamina.dataset.png, nombre); return; }
  const filtro = (el) => !el.classList?.contains('react-flow__handle');
  const vista = lienzo.querySelector('.react-flow__viewport');
  if (vista) {
    const b = limites(vista);
    const nitidez = Math.min(2.5, LADO_MAXIMO / Math.max(b.w, b.h));
    const restaurar = fijarEstilosSvg(vista);
    try {
      const url = await toPng(vista, {
        backgroundColor: '#ffffff',
        width: b.w,
        height: b.h,
        pixelRatio: nitidez,
        filter: filtro,
        style: { width: `${b.w}px`, height: `${b.h}px`, transform: `translate(${-b.x}px, ${-b.y}px) scale(1)` },
      });
      descargar(url, nombre);
    } finally {
      restaurar();
    }
    return;
  }
  const tabla = lienzo.querySelector('table');
  if (tabla) descargar(await toPng(tabla, { backgroundColor: '#ffffff', pixelRatio: 2.5 }), nombre);
}
