// Recorrido «Exposición»: los diagramas por orden de importancia (pedido del profesor), distinto del
// orden del informe que sigue el menú. Textos tomados del guion de exposición del Redactor (07/12/2026).
export const ORDEN_EXPOSICION = ['AG-N2', 'ACD-01', 'ACD-03', 'VL-02', 'VL-04', 'EST-01', 'VP-01', 'SEC-01', 'VP-B', 'GUI-01', 'GUI-03', 'VF-01'];

export const MARCO_TEORICO = [
  'FARMASIL_APP es un sistema de escritorio para el inventario y las ventas de una farmacia. Corre en un solo equipo, lo usa una persona a la vez y no necesita internet. Lo construimos en C# sobre .NET 10, con WPF y el patrón MVVM, y con SQL Server 2025 Express.',
  'Partimos de una condición concreta: el equipo solo conocía C# por Unity. WPF, MVVM, ADO.NET y las transacciones de SQL Server eran nuevos para nosotros. Por eso este informe no muestra todos los diagramas que hicimos, sino los que responden las preguntas que surgen al programar. Por ejemplo, qué módulo puede usar a cuál, dónde vive cada regla y qué se confirma en una misma transacción.',
  'En cuanto al estilo, el sistema es heterogéneo. Combina un repositorio compartido, la base DB_FARMASIL, con módulos organizados en capas que se invocan por interfaces. Toda la arquitectura se derivó del catálogo de requisitos: cada componente, clase y tabla tiene una especificación que lo justifica.',
];

export const CIERRE = 'En resumen, para un equipo que no conocía el stack, los diagramas más valiosos fueron los que funcionan como plantilla. La arquitectura genérica y la matriz de acceso deciden de antemano qué puede usar y consultar cada parte del código. El patrón MVVM, el diálogo común y la baja condicional dicen cómo escribirlo. Resolver estas cuestiones en el diseño costó menos que resolverlas en el código.';

export const PUNTOS = {
  'AG-N2': [
    ['Qué muestra', 'Los trece módulos, las interfaces que ofrece cada uno y las dieciocho dependencias permitidas.'],
    ['Por qué es el primero', 'Es la regla que más se usa al programar. Un módulo solo invoca a los de su lista, a través de su interfaz.'],
    ['Ejemplo', 'Ventas depende de Lotes, Métodos de pago y Restricciones, pero no de Inventario. Los datos del medicamento le llegan a través de Lotes.'],
    ['Cierre', 'Métodos de pago, Proveedores y Usuarios forman la base; Usuarios aporta la sesión a todos.'],
  ],
  'ACD-01': [
    ['Qué muestra', 'El estilo dominante. DB_FARMASIL es un almacén compartido sobre el que operan los módulos y los dos procesos programados.'],
    ['Idea clave', 'No es un repositorio puro, porque los módulos además se invocan entre sí. El sistema combina datos compartidos e invocación explícita.'],
    ['Remarcar', 'La base aplica reglas de integridad que ninguna operación puede saltarse: claves foráneas, restricciones de dominio y unicidad.'],
  ],
  'ACD-03': [
    ['Qué muestra', 'Qué hace cada módulo con cada tabla. Tiene tres colores: el dueño la escribe, otro módulo la lee o la cambia por la interfaz del dueño, y una lectura de verificación es de solo lectura.'],
    ['Por qué importa', 'Decide qué consultas puede contener el repositorio de cada módulo.'],
    ['Ejemplo', 'El stock se lee de dos vistas propiedad de Lotes, para que la definición de stock viva en un solo lugar.'],
  ],
  'VL-02': [
    ['Qué muestra', 'Las quince clases del dominio, con sus asociaciones y su módulo dueño. La entidad Usuario, la decimosexta del diccionario, se modela aparte, con los mecanismos de seguridad.'],
    ['Decisión clave', 'El medicamento (Producto) está separado de sus remesas (Lote). El stock pertenece a la remesa y la venta apunta a una remesa, que se elige por FEFO.'],
    ['Consecuencia', 'Hay dos stocks, el físico y el vendible, y ninguno se guarda como columna.'],
  ],
  'VL-04': [
    ['Qué muestra', 'La plantilla de cada pantalla en cuatro capas: Vista en XAML, VistaModelo, Modelo con el servicio, y Persistencia con el repositorio y la unidad de trabajo.'],
    ['Por qué importa al equipo', 'Responde dónde se escribe cada parte del código.'],
    ['Remarcar', 'La Vista no conoce el Modelo, y el servicio recibe por interfaces lo que necesita de otros módulos.'],
  ],
  'EST-01': [
    ['Qué muestra', 'La regla más delicada del negocio, cuándo una remesa puede venderse. Tiene tres estados: Disponible, Agotado y Bloqueado por devolución.'],
    ['Idea clave', 'Todo cambio de stock recalcula el estado en la misma sentencia.'],
    ['Regla de vendibilidad', 'Medicamento disponible, remesa disponible, con existencias y no vencida. Se verifica al proponer la remesa, al agregar la línea y al confirmar.'],
  ],
  'VP-01': [
    ['Qué muestra', 'Qué ocurre en la interfaz, en el modelo y en la persistencia durante una venta.'],
    ['Idea clave', 'La región transaccional. La cabecera, las líneas y el descuento de stock se confirman juntos o no se confirma nada.'],
  ],
  'SEC-01': [
    ['Qué muestra', 'Cómo colaboran Ventas, Lotes, Restricciones y Métodos de pago, cada uno por su interfaz, para registrar una venta de varias líneas.'],
    ['Remarcar', 'Confirma lo del diagrama 1, porque Ventas nunca consulta a Inventario directamente.'],
  ],
  'VP-B': [
    ['Qué muestra', 'Cómo se elimina un registro que otras tablas referencian. La reutilizan cinco módulos.'],
    ['Idea clave', 'Se intenta el borrado físico. Si la base lo rechaza, se vuelve a un punto de guardado y se aplica una baja lógica, sin perder la transacción.'],
  ],
  'GUI-01': [
    ['Qué muestra', 'El inicio de sesión, la ventana principal y qué módulos ve cada rol.'],
    ['Remarcar', 'Los seis módulos exclusivos de la dueña se ven deshabilitados para la técnica, con el motivo indicado. La técnica sabe qué ofrece el sistema, pero no puede operar lo que no le corresponde.'],
  ],
  'GUI-03': [
    ['Qué muestra', 'La máquina de estados que comparten seis módulos: consulta, alta, ficha, edición y confirmación de baja en un modal.'],
    ['Por qué importa', 'Define los estados que la VistaModelo debe representar. Se implementa una vez y se repite en seis pantallas.'],
  ],
  'VF-01': [
    ['Qué muestra', 'Un solo equipo con Windows 11, la aplicación publicada de forma autocontenida y SQL Server Express como servicio, conectados sin red.'],
    ['Remarcar', 'La edición Express no tiene agente de tareas, así que el respaldo lo dispara el Programador de tareas de Windows hacia un almacenamiento externo.'],
  ],
};
