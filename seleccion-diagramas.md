# Selección definitiva de diagramas — Portal de arquitectura FARMASIL_APP

Fuente: lista definitiva del **Redactor** (06/12/2026). Define el orden del informe y del menú del portal.
Total: **12 diagramas**. Corrección del 06/12/2026: la autora excluyó toda la arquitectura de flujo de datos (salen AFD-01 y AFD-04).
Fuera de alcance: casos de uso, mockups HTML, flujo de datos (AFD), VP-T1, VP-T2 y Arquitectura Genérica Nivel 1.
Marco: **no se usa el modelo 4+1**. Las vistas lógica, de procesos y física entran como entregables del curso, así que en el portal no se agrupan ni se rotulan como "4+1".
Ruta del portal: `#/<código>` (p. ej. `#/AG-N2`, `#/EST-01`). Es lo que el informe citará en los Anexos.

| # | Código | Título | Fuente (C:\dev\ProyectoFarmasil) | Versión | Tipo → componente que lo dibuja | Ocultar (capa de referencias o eliminar) |
|---|---|---|---|---|---|---|
| 1 | AG-N2 | Arquitectura genérica de componentes, nivel 2 | `docs/arquitectura/ArquitecturaGenerica_Nivel2.png` (sin .puml) | — | Grafo (reconstrucción manual) → React Flow | Nada |
| 2 | EST-01 | Estados de la remesa | `docs/diagramas/plaintext-Comportamiento/EST-01_Lote.puml` | v03.00 | Estados → React Flow | Códigos ESP en las etiquetas, las 3 notas |
| 3 | SEC-01 | Secuencia del registro de venta | `docs/diagramas/plaintext-Comportamiento/SEC-01_Venta.puml` | — | Secuencia → SVG propio | SELECT/INSERT literales (opcional). Conservar loop/alt y la nota final |
| 4 | VL-02 | Modelo de dominio | `docs/diagramas/plaintext-VistaLogica/VL-02_ModeloDominio.puml` | v02.00 | Clases → React Flow | Notas de restricciones {…}, nota de mecanismos comunes |
| 5 | VL-04 | Patrón MVVM aplicado a Ventas | `docs/diagramas/plaintext-VistaLogica/VL-04_MVC_Ventas.puml` | v01.00 | Grafo por capas → React Flow | Lista de IDs de controles de VentaView. Conservar la nota "La Vista no conoce el Modelo" |
| 6 | VP-01 | Registro de venta | `docs/diagramas/plaintext-VistaProcesos/VP-01_Venta.puml` | v01.00 | Actividad con carriles → React Flow | Nota de trazabilidad |
| 7 | VP-B | Baja condicional | `docs/diagramas/plaintext-VistaProcesos/VP-B_BajaCondicional.puml` | v02.00 | Actividad → React Flow | Línea "Trazabilidad". Conservar la nota del punto de guardado |
| 8 | VF-01 | Despliegue | `docs/diagramas/plaintext-VistaFisica/VF-01_Despliegue.puml` | — | Despliegue → React Flow | Nota de TCP/IP, referencias RNF |
| 9 | ACD-01 | Repositorio DB_FARMASIL y sus agentes | `docs/diagramas/plaintext-CentradaDatos/ACD-01_RepositorioAgentes.puml` | v01.00 | Grafo → React Flow | Referencias DEC/H en etiquetas y notas |
| 10 | ACD-03 | Matriz de acceso de los módulos al repositorio | `docs/diagramas/plaintext-CentradaDatos/ACD-03_MatrizAccesoRepositorio.puml` | v01.00 | Tabla → tabla HTML | 3 líneas finales de comentario. ✅ Definitiva: la celda LOT/PRO cambia (ver más abajo) |
| 11 | GUI-01 | Navegación global y acceso por rol | `docs/diagramas/plaintext-GUIS/GUI-01_NavegacionGlobalRoles.puml` | v01.01 | Grafo → React Flow | Leyenda, salvo la línea de permisos de T. Cada pantalla muestra solo su código ART-MKP |
| 12 | GUI-03 | Diálogo común de mantenimiento | `docs/diagramas/plaintext-GUIS/GUI-03_DialogoMantenimiento.puml` | v01.01 | Estados → React Flow | Líneas de la leyenda con patrones de IDs |

## Justificación por diagrama (texto para el panel lateral)
1. **AG-N2.** Fija los 13 módulos, sus interfaces y las 18 dependencias permitidas. Es lo primero que lee quien implementa un módulo.
2. **EST-01.** Concentra la regla más delicada: cuándo una remesa puede venderse. Cada transición tiene su operación y su guarda.
3. **SEC-01.** Muestra cómo colaboran Ventas, Lotes, Restricciones y Métodos de pago, a través de sus interfaces, para registrar una venta de varias líneas en una sola transacción.
4. **VL-02.** Separa el medicamento de sus remesas y muestra las 16 entidades con sus módulos dueños.
5. **VL-04.** Es la plantilla de implementación de cada pantalla (Vista, VistaModelo, Modelo, Persistencia) y responde dónde se escribe cada parte del código.
6. **VP-01.** Delimita por capas qué ocurre en la interfaz, el modelo y la persistencia, y marca la región transaccional: cabecera, líneas y descuento de stock se confirman juntos.
7. **VP-B.** Subactividad que reutilizan cinco módulos: borrado físico y, si una clave foránea lo impide, baja lógica desde un punto de guardado con XACT_ABORT desactivado.
8. **VF-01.** Un solo equipo con la aplicación autocontenida, SQL Server Express como servicio y el respaldo fuera del equipo.
9. **ACD-01.** Explica el estilo dominante: un repositorio compartido más invocación explícita entre módulos.
10. **ACD-03.** Decide qué consultas puede contener el repositorio de cada módulo: como dueño, a través de una interfaz o como lectura de verificación.
11. **GUI-01.** Ingreso, ventana principal y los dos grupos de destinos, con el código de cada pantalla.
12. **GUI-03.** Los seis módulos de mantenimiento comparten esta máquina de estados, que define los estados que representa la VistaModelo.

## ACD-03: decisión del Arquitecto (06/12/2026)
La fuente del repositorio todavía no incluye este cambio; se corregirá con un issue propio. Mientras tanto, el portal usa lo siguiente:
- **Vista limpia (por defecto; es la del informe):** `public/fuentes/ACD-03.puml`, copia de la versión generada por el Redactor.
  - Celda LOT/PRO: `<#FFD9A8> R IInvent. · R V`, con el color de lectura de verificación.
  - Leyenda: `R V` = lectura de verificación, sin números H ni DEC.
  - Línea añadida: «Lotes lee TBL_PRODUCTOS en solo lectura desde su Persistencia, además de usar IInvent.»
- **Capa de referencias (opcional en el portal):** la fuente del repositorio con tres cambios, sin tocar nada más.
  - Celda LOT/PRO = `<#FFD9A8> R IInvent. · R H5`.
  - Leyenda `R Hn` = «… lista cerrada H1 a H5 (DEC-055, DEC-056, DEC-087)».
  - La línea de H5 se reemplaza por «H5: Lotes lee TBL_PRODUCTOS en solo lectura desde su Persistencia (DEC-087). El número se reutilizó: la H5 anterior, de Devoluciones, se retiró con DEC-057.»
  - Correspondencia entre las celdas limpias `R V` y las de referencias: VEN/CMP = H1, INV/VSF = H2, REA·GL/VSV = H2, LOT/ODV = H3, LOT/DDV = H3, PRV/ODV = H4, LOT/PRO = H5.

## Pendientes
- Las versiones v01.01 de GUI ya están confirmadas en git (commit 4514226, PR #219 del 05/12/2026), no solo en la carpeta de trabajo.
