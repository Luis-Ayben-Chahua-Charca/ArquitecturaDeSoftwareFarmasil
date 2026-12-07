# Requisitos, riesgos y trazabilidad — FARMASIL_APP

Copia de los documentos de requisitos del repositorio del sistema, para consultarlos junto al portal de arquitectura.
Los códigos que aparecen en los diagramas (ESP-xxxx, RNF-xxxx, EDU-xxxx, ILA-xxxx) remiten a estos documentos.

| Documento | Contenido | Versión de origen |
| --- | --- | --- |
| [01-educciones.md](01-educciones.md) | 13 educciones (EDU), una por módulo, con el mapa de módulos | 13/11/2026 |
| [02-ilaciones.md](02-ilaciones.md) | 52 ilaciones (ILA-0001 a ILA-0052), cuatro por módulo | 30/11/2026 |
| [03-especificaciones.md](03-especificaciones.md) | 52 especificaciones (ESP-0001 a ESP-0052) | 30/11/2026 |
| [08-requisitos-no-funcionales.md](08-requisitos-no-funcionales.md) | 10 requisitos no funcionales (RNF-0001 a RNF-0010) | 09/11/2026 |
| [10-gestion-riesgos.md](10-gestion-riesgos.md) | Riesgos de las 52 ilaciones y riesgos generales (RG) | v12.00, 14/11/2026 |
| [04-trazabilidad.md](04-trazabilidad.md) | Matriz educción → ilación → especificación → artefactos | 09/11/2026 |

## Módulos

| # | Educción | Módulo | Ilaciones | Especificaciones |
| --- | --- | --- | --- | --- |
| 1 | EDU-0001 | Gestión de ventas | ILA-0001 a ILA-0004 | ESP-0001 a ESP-0004 |
| 2 | EDU-0002 | Gestión de inventario | ILA-0005 a ILA-0008 | ESP-0005 a ESP-0008 |
| 3 | EDU-0003 | Gestión de documentación tributaria | ILA-0009 a ILA-0012 | ESP-0009 a ESP-0012 |
| 4 | EDU-0004 | Gestión de alertas de productos vencidos | ILA-0013 a ILA-0016 | ESP-0013 a ESP-0016 |
| 5 | EDU-0009 | Gestión de métodos de pago | ILA-0017 a ILA-0020 | ESP-0017 a ESP-0020 |
| 6 | EDU-0010 | Gestión de reportes de ventas | ILA-0021 a ILA-0024 | ESP-0021 a ESP-0024 |
| 7 | EDU-0011 | Gestión de devoluciones a proveedores | ILA-0025 a ILA-0028 | ESP-0025 a ESP-0028 |
| 8 | EDU-0012 | Gestión de alertas de restricciones de venta | ILA-0029 a ILA-0032 | ESP-0029 a ESP-0032 |
| 9 | EDU-0013 | Gestión de usuarios | ILA-0033 a ILA-0036 | ESP-0033 a ESP-0036 |
| 10 | EDU-0014 | Gestión de proveedores | ILA-0037 a ILA-0040 | ESP-0037 a ESP-0040 |
| 11 | EDU-0015 | Gestión de lotes | ILA-0041 a ILA-0044 | ESP-0041 a ESP-0044 |
| 12 | EDU-0016 | Gestión de reabastecimiento | ILA-0045 a ILA-0048 | ESP-0045 a ESP-0048 |
| 13 | EDU-0017 | Gestión de comparación de precios de proveedores | ILA-0049 a ILA-0052 | ESP-0049 a ESP-0052 |

## Origen

Copiados sin cambios del repositorio del sistema FARMASIL_APP (`catalogo/` y `riesgos/`) el 06/12/2026.
Si el catálogo cambia allí, estas copias deben actualizarse.
