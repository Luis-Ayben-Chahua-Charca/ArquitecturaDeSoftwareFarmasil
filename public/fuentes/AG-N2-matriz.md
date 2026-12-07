Fuente: docs/arquitectura/Insumo_Matriz_Interfaces_ArquitecturaGenerica_v2.md (v2.00)
AG-N2 no tiene .puml: el portal lo reconstruye desde esta matriz (secciones 3 y 4).

## 3. Usuarios como aspecto transversal (no como nodo de dependencia regular)

Igual que RNF-0006 (control de acceso) se trató como aspecto transversal en la primera versión del diagrama — no como un componente más en la cadena de dependencias — **Usuarios se mantiene fuera de las flechas de dependencia de negocio**, por dos razones que ya se habían fijado:

- Su relación con otros módulos es de **autoría** (`id_usuario` como FK en `TBL_REGISTRO_VENTAS`, `TBL_ORDENES_DEVOLUCION` y, ahora, `TBL_COTIZACIONES_PROVEEDOR`), no de lógica de negocio: ningún módulo necesita "preguntarle" a Usuarios una regla de negocio para poder operar, solo registra quién hizo la operación.
- Dibujarlo como nodo regular obligaría a trazar flechas desde casi todos los módulos hacia Usuarios, saturando el diagrama con una relación que es la misma en todos los casos (sesión activa + autoría), exactamente el motivo por el que RNF-0006 ya se representa como aspecto transversal y no como componente en cadena.

En la matriz de la Sección 4, las celdas donde un módulo usa Usuarios solo para autoría están marcadas con **`T`** (transversal), no con `1`, para que al dibujar el diagrama se representen con la notación que ya usaste para el aspecto de seguridad (por ejemplo, una nota o un ícono de candado adosado al módulo, no una flecha de dependencia con lollipop).

---

## 4. Matriz de dependencias (13×13)

Lectura: la fila **depende de** la columna (necesita esa interfaz para completar al menos una de sus operaciones). `1` = dependencia de negocio regular. `T` = dependencia transversal (autoría/control de acceso vía Usuarios, no lógica de negocio). `0` = sin dependencia directa.

| ↓ depende de → | VEN | INV | DOC | ALV | PAG | REP | DEV | RES | USR | PRV | LOT | REA | COT |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| **VEN** | — | 0 | 0 | 0 | 1 | 0 | 0 | 1 | T | 0 | 1 | 0 | 0 |
| **INV** | 0 | — | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| **DOC** | 1 | 0 | — | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **ALV** | 0 | 0 | 0 | — | 0 | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| **PAG** | 0 | 0 | 0 | 0 | — | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **REP** | 1 | 0 | 0 | 0 | 0 | — | 0 | 0 | T | 0 | 0 | 0 | 0 |
| **DEV** | 0 | 0 | 0 | 0 | 0 | 0 | — | 0 | T | 1 | 1 | 0 | 0 |
| **RES** | 0 | 1 | 0 | 0 | 0 | 0 | 0 | — | 0 | 0 | 0 | 0 | 0 |
| **USR** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 0 | 0 | 0 | 0 |
| **PRV** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 0 | 0 | 0 |
| **LOT** | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | — | 0 | 0 |
| **REA** | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | — | 0 |
| **COT** | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | T | 1 | 0 | 1 | — |

**Lectura rápida de filas en cero:** Métodos de Pago, Usuarios y Proveedores son los tres componentes **sin dependencias salientes** (nodos hoja / catálogo puro): no necesitan de ningún otro módulo para completar sus propias operaciones. Son, junto con Inventario (que solo depende de Proveedores), la capa más estable del sistema — la que menos cambia cuando se agrega un módulo nuevo, como de hecho ocurrió con Reabastecimiento y Cotizaciones, que se apoyaron en Inventario, Lotes y Proveedores sin que estos tres tuvieran que cambiar su propio comportamiento.

---

