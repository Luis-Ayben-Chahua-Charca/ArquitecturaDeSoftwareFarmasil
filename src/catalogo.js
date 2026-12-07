export const REPOSITORIO = 'https://github.com/Luis-Ayben-Chahua-Charca/ArquitecturaDeSoftwareFarmasil';

// Orden del informe y del menú (lista definitiva del Redactor, 06/12/2026; ver seleccion-diagramas.md).
// "listo" marca los diagramas que ya tienen su JSON en public/diagramas/.
export const CATALOGO = [
  { codigo: 'AF-01', titulo: 'Arquitectura final integrada', entregable: 'Arquitectura final', listo: true },
  { codigo: 'AG-N2', titulo: 'Arquitectura genérica de componentes, nivel 2', entregable: 'Arquitectura genérica', listo: true },
  { codigo: 'EST-01', titulo: 'Estados de la remesa', entregable: 'Comportamiento', listo: true },
  { codigo: 'SEC-01', titulo: 'Secuencia del registro de venta', entregable: 'Comportamiento', listo: true },
  { codigo: 'VL-02', titulo: 'Modelo de dominio', entregable: 'Vista lógica', listo: true },
  { codigo: 'VL-04', titulo: 'Patrón MVVM aplicado a Ventas', entregable: 'Vista lógica', listo: true },
  { codigo: 'VP-01', titulo: 'Registro de venta', entregable: 'Vista de procesos', listo: true },
  { codigo: 'VP-B', titulo: 'Baja condicional', entregable: 'Vista de procesos', listo: true },
  { codigo: 'VF-01', titulo: 'Despliegue', entregable: 'Vista física', listo: true },
  { codigo: 'ACD-01', titulo: 'Repositorio DB_FARMASIL y sus agentes', entregable: 'Arquitectura centrada en datos', listo: true },
  { codigo: 'ACD-03', titulo: 'Matriz de acceso de los módulos al repositorio', entregable: 'Arquitectura centrada en datos', listo: true },
  { codigo: 'GUI-01', titulo: 'Navegación global y acceso por rol', entregable: 'Arquitectura de GUIs', listo: true },
  { codigo: 'GUI-03', titulo: 'Diálogo común de mantenimiento', entregable: 'Arquitectura de GUIs', listo: true },
];

export const CAPAS = {
  notas: { nombre: 'Notas', ayuda: 'Notas explicativas del diagrama' },
  referencias: { nombre: 'Referencias', ayuda: 'Códigos ESP, RNF y DEC, y trazabilidad' },
  detalle: { nombre: 'Detalle técnico', ayuda: 'Identificadores de controles y SQL literal' },
};
