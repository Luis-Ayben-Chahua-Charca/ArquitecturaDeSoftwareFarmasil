import { Background, Controls, ReactFlow, ReactFlowProvider } from '@xyflow/react';

// Láminas ya dibujadas (p. ej. AF-01): la figura va suelta en el mismo lienzo que los demás diagramas,
// con zoom, desplazamiento y pantalla completa. El botón PNG descarga la versión en alta resolución.
function NodoImagen({ data }) {
  return <img className="lamina-imagen" src={data.src} alt={data.alt} width={data.ancho} height={data.alto} draggable={false} />;
}
const TIPOS = { imagen: NodoImagen };

export default function VisorImagen({ datos }) {
  const nodos = [{
    id: 'lamina',
    type: 'imagen',
    position: { x: 0, y: 0 },
    data: { src: datos.imagen, alt: datos.leyenda, ancho: datos.ancho, alto: datos.alto },
    width: datos.ancho,
    height: datos.alto,
    draggable: false,
    selectable: false,
  }];
  return (
    <div className="lamina-lienzo" data-png={datos.png}>
      <ReactFlowProvider>
        <ReactFlow
          nodes={nodos}
          edges={[]}
          nodeTypes={TIPOS}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          minZoom={0.1}
          maxZoom={4}
          fitView
          fitViewOptions={{ padding: 0.04 }}
        >
          <Background gap={24} size={1} color="#d9d8e6" />
          <Controls showInteractive={false} position="bottom-left" />
        </ReactFlow>
      </ReactFlowProvider>
    </div>
  );
}
