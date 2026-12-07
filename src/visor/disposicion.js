// Disposición inicial automática. Solo se usa cuando un diagrama todavía no tiene posiciones
// guardadas (o cuando la autora pide "Reorganizar"); después manda lo que ella acomode.
// ELK pesa ~1,4 MB: se carga solo si hace falta disponer (los diagramas publicados ya traen posiciones).
let elk;
async function obtenerElk() {
  if (!elk) {
    const { default: ELK } = await import('elkjs/lib/elk.bundled.js');
    elk = new ELK();
  }
  return elk;
}

// Grafos con paquetes anidados (vista lógica, centrada en datos…): ELK "layered" de arriba abajo.
export async function disponerGrafo(datos, medidas) {
  const motor = await obtenerElk();
  // Las notas sueltas de una capa apagada al inicio no entran en ELK (dejarían huecos al ocultarse):
  // se apilan después en una columna a la derecha, unidas a su elemento por la línea de nota.
  const aparte = new Set(datos.nodos
    .filter((n) => n.tipo === 'nota' && !n.padre && n.capa && datos.capas?.[n.capa] === false)
    .map((n) => n.id));
  const porPadre = new Map();
  for (const n of datos.nodos) {
    if (aparte.has(n.id)) continue;
    const p = n.padre || null;
    if (!porPadre.has(p)) porPadre.set(p, []);
    porPadre.get(p).push(n);
  }
  // La cabecera de un grupo crece con su descripción (p. ej. los nodos de despliegue).
  const lineas = (t) => (t ? String(t).split('\n').length : 0);
  const construir = (n) => {
    if (n.tipo === 'grupo') {
      const arriba = 46 + 17 * lineas(n.descripcion);
      return {
        id: n.id,
        layoutOptions: { 'elk.padding': `[top=${arriba},left=22,bottom=22,right=22]` },
        children: (porPadre.get(n.id) || []).map(construir),
      };
    }
    const m = medidas[n.id] || { width: 140, height: 40 };
    return { id: n.id, width: m.width, height: m.height };
  };
  const grafo = {
    id: 'raiz',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': datos.direccion || 'DOWN',
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
      'elk.layered.spacing.nodeNodeBetweenLayers': '64',
      'elk.spacing.nodeNode': '36',
      'elk.spacing.componentComponent': '36',
      'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
    },
    children: (porPadre.get(null) || []).map(construir),
    // Herencia y realización se invierten para que lo general quede arriba.
    edges: datos.aristas.filter((a) => !aparte.has(a.origen) && !aparte.has(a.destino)).map((a) => {
      const invertir = a.tipo === 'herencia' || a.tipo === 'realizacion';
      return { id: a.id, sources: [invertir ? a.destino : a.origen], targets: [invertir ? a.origen : a.destino] };
    }),
  };
  let res;
  try {
    res = await motor.layout(grafo);
  } catch {
    // Si ELK rechaza las aristas que llegan a un grupo, se dispone sin ellas.
    const grupos = new Set(datos.nodos.filter((n) => n.tipo === 'grupo').map((n) => n.id));
    grafo.edges = grafo.edges.filter((e) => !grupos.has(e.sources[0]) && !grupos.has(e.targets[0]));
    res = await motor.layout(grafo);
  }
  const pos = {};
  const recorrer = (n) => {
    for (const h of n.children || []) {
      pos[h.id] = { x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.width), h: Math.round(h.height) };
      recorrer(h);
    }
  };
  recorrer(res);

  if (aparte.size) {
    const absoluto = (id) => {
      let x = 0;
      let y = 0;
      for (let n = datos.nodos.find((m) => m.id === id); n; n = datos.nodos.find((m) => m.id === n.padre)) {
        x += pos[n.id]?.x ?? 0;
        y += pos[n.id]?.y ?? 0;
      }
      return { x, y };
    };
    const raices = (porPadre.get(null) || []).map((n) => pos[n.id]).filter(Boolean);
    const derecha = Math.max(...raices.map((p) => p.x + p.w)) + 90;
    const notas = [...aparte].map((id) => {
      const arista = datos.aristas.find((a) => a.tipo === 'nota' && (a.origen === id || a.destino === id));
      const destino = arista && (arista.origen === id ? arista.destino : arista.origen);
      return { id, orden: destino ? absoluto(destino).y : Infinity };
    }).sort((a, b) => a.orden - b.orden);
    let y = Math.min(...raices.map((p) => p.y));
    for (const { id } of notas) {
      const m = medidas[id] || { width: 200, height: 60 };
      pos[id] = { x: Math.round(derecha), y: Math.round(y), w: m.width, h: m.height };
      y += m.height + 24;
    }
  }
  return pos;
}

// Diagramas de actividad con carriles: la fila sale del orden del flujo (camino más largo,
// sin las aristas de retorno de los bucles) y la columna, del carril de cada nodo.
export function disponerCarriles(datos, medidas) {
  const CAB = 44; // alto de la cabecera del carril
  const GAP_FILA = 34;
  const GAP_X = 28;
  const MARGEN = 30;
  const flujo = datos.nodos.filter((n) => n.tipo !== 'nota' && n.tipo !== 'grupo');
  const ids = new Set(flujo.map((n) => n.id));
  const aristas = datos.aristas.filter((a) => a.tipo === 'flujo' && !a.retorno && ids.has(a.origen) && ids.has(a.destino));

  // Orden topológico (Kahn) y rango = camino más largo desde el inicio.
  const entrada = new Map(flujo.map((n) => [n.id, 0]));
  const sal = new Map(flujo.map((n) => [n.id, []]));
  for (const a of aristas) {
    entrada.set(a.destino, entrada.get(a.destino) + 1);
    sal.get(a.origen).push(a.destino);
  }
  const rango = new Map(flujo.map((n) => [n.id, 0]));
  const cola = flujo.filter((n) => entrada.get(n.id) === 0).map((n) => n.id);
  while (cola.length) {
    const id = cola.shift();
    for (const d of sal.get(id)) {
      rango.set(d, Math.max(rango.get(d), rango.get(id) + 1));
      entrada.set(d, entrada.get(d) - 1);
      if (entrada.get(d) === 0) cola.push(d);
    }
  }

  const tam = (id) => medidas[id] || { width: 140, height: 40 };
  const nFilas = Math.max(...rango.values()) + 1;
  const carriles = datos.carriles.map((c) => c.id);
  const celdas = new Map(); // "carril|fila" -> [ids]
  for (const n of flujo) {
    const k = `${n.carril}|${rango.get(n.id)}`;
    if (!celdas.has(k)) celdas.set(k, []);
    celdas.get(k).push(n.id);
  }
  const anchoCelda = (ids2) => ids2.reduce((s, id) => s + tam(id).width, 0) + GAP_X * (ids2.length - 1);

  // Ancho de cada carril.
  const anchoCarril = {};
  for (const c of carriles) {
    let max = 220;
    for (let f = 0; f < nFilas; f++) max = Math.max(max, anchoCelda(celdas.get(`${c}|${f}`) || []) + 2 * MARGEN);
    anchoCarril[c] = Math.round(max);
  }
  // Las notas "junto" a un nodo agrandan su carril para caber a la derecha.
  const notas = datos.nodos.filter((n) => n.tipo === 'nota' && n.junto);
  for (const nota of notas) {
    const obj = flujo.find((n) => n.id === nota.junto);
    if (!obj) continue;
    const celda = celdas.get(`${obj.carril}|${rango.get(obj.id)}`) || [];
    const necesario = anchoCelda(celda) + 2 * MARGEN + 2 * (tam(nota.id).width + 24);
    anchoCarril[obj.carril] = Math.max(anchoCarril[obj.carril], Math.round(necesario));
  }
  const xCarril = {};
  let x = 0;
  for (const c of carriles) { xCarril[c] = x; x += anchoCarril[c]; }
  const anchoTotal = x;

  // Altura de cada fila.
  const yFila = [];
  let y = CAB + 26;
  for (let f = 0; f < nFilas; f++) {
    yFila.push(y);
    let alto = 0;
    for (const c of carriles) for (const id of celdas.get(`${c}|${f}`) || []) alto = Math.max(alto, tam(id).height);
    y += alto + GAP_FILA;
  }
  const altoTotal = y + 10;

  const pos = {};
  for (const [k, lista] of celdas) {
    const [c, f] = k.split('|');
    const fila = Number(f);
    let alto = 0;
    for (const id of lista) alto = Math.max(alto, tam(id).height);
    let cx = xCarril[c] + (anchoCarril[c] - anchoCelda(lista)) / 2;
    for (const id of lista) {
      const t = tam(id);
      pos[id] = { x: Math.round(cx), y: Math.round(yFila[fila] + (alto - t.height) / 2), w: t.width, h: t.height };
      cx += t.width + GAP_X;
    }
  }

  // Barras de bifurcación: abarcan los nodos que conectan.
  for (const n of flujo.filter((m) => m.tipo === 'barra')) {
    const vecinos = datos.aristas
      .filter((a) => a.origen === n.id || a.destino === n.id)
      .map((a) => (a.origen === n.id ? a.destino : a.origen))
      .filter((id) => pos[id]);
    const centros = vecinos.map((id) => pos[id].x + pos[id].w / 2);
    const x1 = Math.min(...centros) - 50;
    const x2 = Math.max(...centros) + 50;
    pos[n.id] = { ...pos[n.id], x: Math.round(x1), w: Math.round(Math.max(140, x2 - x1)), h: 8 };
  }

  // Notas junto a su nodo (a la derecha, o a la izquierda si no caben).
  for (const nota of notas) {
    const p = pos[nota.junto];
    if (!p) continue;
    const t = tam(nota.id);
    const obj = flujo.find((n) => n.id === nota.junto);
    const derechaLibre = p.x + p.w + 24 + t.width <= xCarril[obj.carril] + anchoCarril[obj.carril] - 8;
    pos[nota.id] = {
      x: Math.round(derechaLibre ? p.x + p.w + 24 : p.x - 24 - t.width),
      y: Math.round(p.y + p.h / 2 - t.height / 2),
      w: t.width,
      h: t.height,
    };
  }

  // Leyendas sin carril: a la derecha de todo.
  let yLeyenda = CAB + 26;
  for (const n of datos.nodos.filter((m) => m.tipo === 'nota' && !m.junto)) {
    const t = tam(n.id);
    pos[n.id] = { x: anchoTotal + 40, y: yLeyenda, w: t.width, h: t.height };
    yLeyenda += t.height + 20;
  }

  // Carriles (fondo).
  for (const c of datos.carriles) {
    pos[`carril:${c.id}`] = { x: xCarril[c.id], y: 0, w: anchoCarril[c.id], h: Math.round(altoTotal) };
  }

  // Regiones: rodean a sus miembros.
  for (const g of datos.nodos.filter((m) => m.tipo === 'grupo' && m.miembros)) {
    const ms = g.miembros.map((id) => pos[id]).filter(Boolean);
    const x1 = Math.min(...ms.map((p) => p.x)) - 20;
    const y1 = Math.min(...ms.map((p) => p.y)) - 34;
    const x2 = Math.max(...ms.map((p) => p.x + p.w)) + 20;
    const y2 = Math.max(...ms.map((p) => p.y + p.h)) + 16;
    pos[g.id] = { x: Math.round(x1), y: Math.round(y1), w: Math.round(x2 - x1), h: Math.round(y2 - y1) };
  }
  return pos;
}
