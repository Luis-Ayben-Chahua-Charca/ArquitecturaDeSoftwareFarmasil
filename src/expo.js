// El recorrido «Exposición» es material interno del presentador. src/exposicion.js no se versiona
// (está en .gitignore) y solo se carga con el servidor de desarrollo local: sin ese archivo, o en la
// versión publicada, EXPO es null y el portal no muestra nada del recorrido.
const encontrados = import.meta.env.DEV ? import.meta.glob('./exposicion.js', { eager: true }) : {};

export const EXPO = import.meta.env.DEV ? encontrados['./exposicion.js'] ?? null : null;
export const ORDEN_EXPOSICION = EXPO?.ORDEN_EXPOSICION ?? [];
