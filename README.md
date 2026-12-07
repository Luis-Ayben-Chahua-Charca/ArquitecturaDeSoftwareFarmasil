# Arquitectura de software — FARMASIL_APP

Portal web interactivo con la **arquitectura final** de FARMASIL_APP, el sistema de gestión de una farmacia
(ventas, inventario por remesas, documentación tributaria, alertas de vencimiento y nueve módulos más),
desarrollado en WPF (.NET 10) con SQL Server Express.

**Portal:** <https://luis-ayben-chahua-charca.github.io/ArquitecturaDeSoftwareFarmasil/>

## Qué contiene

### Diagramas de la arquitectura final

Doce diagramas, en el orden del informe. Cada uno tiene su propia dirección (`…/#/<código>`).

| Entregable | Código | Diagrama |
| --- | --- | --- |
| Arquitectura genérica | AG-N2 | Arquitectura genérica de componentes, nivel 2 |
| Comportamiento | EST-01 | Estados de la remesa |
| Comportamiento | SEC-01 | Secuencia del registro de venta |
| Vista lógica | VL-02 | Modelo de dominio |
| Vista lógica | VL-04 | Patrón MVVM aplicado a Ventas |
| Vista de procesos | VP-01 | Registro de venta |
| Vista de procesos | VP-B | Baja condicional |
| Vista física | VF-01 | Despliegue |
| Arquitectura centrada en datos | ACD-01 | Repositorio DB_FARMASIL y sus agentes |
| Arquitectura centrada en datos | ACD-03 | Matriz de acceso de los módulos al repositorio |
| Arquitectura de GUIs | GUI-01 | Navegación global y acceso por rol |
| Arquitectura de GUIs | GUI-03 | Diálogo común de mantenimiento |

En cada diagrama se puede:

- acercar, alejar, desplazar y verlo en pantalla completa;
- descargarlo completo como imagen PNG en alta resolución con el botón **PNG**, con las capas que estén encendidas;
- encender o apagar capas: **Notas**, **Referencias** (códigos ESP, RNF y DEC) y **Detalle técnico**
  (identificadores de controles y SQL literal);
- hacer clic en un elemento para ver su detalle, sus relaciones y su trazabilidad en el panel lateral;
- leer por qué entra en la arquitectura final y consultar su fuente PlantUML.

ACD-03 es una matriz y se muestra como tabla; con **Referencias** sus lecturas de verificación muestran
su número H. AG-N2 no tiene fuente PlantUML: se reconstruyó desde la matriz de dependencias v2.00.
Como en el diagrama original, AG-N2 dibuja una interfaz por cada dependencia, entre el proveedor y quien la usa.

VL-02 y VL-04 se abren en una vista simple pensada para exponer: cada clase muestra una breve descripción
y solo los nombres de sus atributos y operaciones, y VL-02 agrupa los paquetes por capa con el color de su
módulo. Con **Referencias** cada clase muestra sus códigos ESP; con **Detalle técnico** el diagrama vuelve
a su forma completa, con tipos, firmas y la disposición original. SEC-01 usa una letra más grande para que
las capturas se lean bien.

La trazabilidad enlaza cada elemento con los requisitos de los que sale: la educción de su módulo si
es general (un componente, un paquete, una fila de ACD-03), o la especificación y su ilación si es
específico (un estado de GUI-03, una transición de EST-01). Un elemento sin trazabilidad propia muestra la
de su contenedor, y cada código abre la línea exacta del documento en `docs/requisitos/`.

### Recorrido «Exposición»

El botón **Exposición** de la cabecera (o la dirección `…/?expo#/AG-N2`) recorre los diagramas por orden
de importancia, que no es el del informe: AG-N2, ACD-01, ACD-03, VL-02, VL-04, EST-01, VP-01, SEC-01,
VP-B, GUI-01, GUI-03 y VF-01. Una barra sobre el diagrama ofrece anterior y siguiente, y también se avanza
con las flechas o con Av Pág y Re Pág, que es lo que envían los presentadores inalámbricos. El panel
muestra los puntos del guion de cada diagrama, con el marco teórico en el primero y el cierre en el último.

El criterio de selección está en [seleccion-diagramas.md](seleccion-diagramas.md).

### Requisitos, riesgos y trazabilidad

En [docs/requisitos/](docs/requisitos/):

- [Educciones](docs/requisitos/01-educciones.md) (13, una por módulo)
- [Ilaciones](docs/requisitos/02-ilaciones.md) (52)
- [Especificaciones](docs/requisitos/03-especificaciones.md) (52)
- [Requisitos no funcionales](docs/requisitos/08-requisitos-no-funcionales.md) (10)
- [Gestión de riesgos](docs/requisitos/10-gestion-riesgos.md)
- [Matriz de trazabilidad](docs/requisitos/04-trazabilidad.md)

## Uso local

Requiere Node.js 22 o posterior.

```powershell
npm install
npm run dev
```

- Vista pública: <http://localhost:5173/#/VL-04>
- **Modo edición** (solo en local): <http://localhost:5173/?edit=true#/VL-04>
  - Arrastra los nodos; al seleccionar grupos, carriles o barras se redimensionan desde sus bordes.
  - Las etiquetas de las flechas también se arrastran; «Devolver la etiqueta a su sitio» deshace el movimiento.
  - Para crear una relación, arrastra el punto morado del borde derecho de un elemento y suéltalo sobre otro.
    También se crea desde el panel, con «Nueva relación desde este elemento».
  - **Color**: por omisión cada elemento hereda el color de su módulo en AG-N2 según su trazabilidad
    (si toca más de dos módulos queda sin color). En el panel se fija otro de la paleta, gris para actores
    y equipo, «sin color» o uno libre; «A» vuelve al automático. ACD-03 conserva sus propios colores.
  - Un elemento se puede duplicar (con o sin sus relaciones) o eliminar. En una relación se cambian el tipo,
    los extremos, el sentido y el punto exacto del lado por el que sale o llega.
  - En el panel **Edición** se cambian textos, la capa de cada elemento, el trazado de las flechas y
    «Ocultar en la versión publicada», que lo quita del sitio sin borrarlo.
  - **Guardar** escribe `public/diagramas/<código>.json`. El sitio publicado no tiene modo edición.

Si cambian los documentos de `docs/requisitos/`, regenera el índice que usa el panel:

```powershell
npm run trazabilidad
```

## Estructura

| Ruta | Contenido |
| --- | --- |
| `public/diagramas/*.json` | Un archivo por diagrama: elementos, relaciones, capas y posiciones |
| `public/fuentes/` | Fuente PlantUML de cada diagrama (pestaña «Fuente» del portal); la matriz en el caso de AG-N2 |
| `src/catalogo.js` | Orden del menú y estado de cada diagrama |
| `src/trazabilidad.json` | Índice EDU, ILA, ESP y RNF con su archivo y línea; lo genera `scripts/trazabilidad.mjs` |
| `src/visor/` | Visores: grafo, estados y actividad (React Flow + ELK), secuencia (SVG) y tabla (HTML) |
| `docs/requisitos/` | Educciones, ilaciones, especificaciones, RNF, riesgos y trazabilidad |

## Publicación

Cada `push` a `main` ejecuta [.github/workflows/pages.yml](.github/workflows/pages.yml), que construye el sitio
y lo publica en GitHub Pages (*Settings → Pages → Source: GitHub Actions*).
