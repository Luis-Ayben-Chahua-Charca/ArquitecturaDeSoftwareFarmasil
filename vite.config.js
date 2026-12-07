import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// Solo en desarrollo: el modo edición envía aquí el JSON de un diagrama y se escribe
// en public/diagramas/<código>.json. En GitHub Pages este punto no existe.
function guardarDiagramas() {
  const carpeta = path.resolve('public/diagramas');
  return {
    name: 'guardar-diagramas',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__guardar', (req, res) => {
        const codigo = decodeURIComponent((req.url || '').replace(/^\//, ''));
        if (req.method !== 'POST' || !/^[A-Z]{2,4}-[A-Z0-9]{1,3}$/.test(codigo)) {
          res.statusCode = 400;
          res.end('Solicitud no válida');
          return;
        }
        let cuerpo = '';
        req.on('data', (trozo) => { cuerpo += trozo; });
        req.on('end', () => {
          try {
            const datos = JSON.parse(cuerpo);
            if (datos.codigo !== codigo) throw new Error('El código no coincide');
            fs.writeFileSync(path.join(carpeta, `${codigo}.json`), JSON.stringify(datos, null, 2) + '\n', 'utf8');
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
          } catch (error) {
            res.statusCode = 400;
            res.end(String(error.message || error));
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), guardarDiagramas()],
});
