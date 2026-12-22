# Contratos de la trayectoria para las pantallas

Lo que usan las pantallas para registros, soportes, recordatorios y Excel. La
forma de respuesta y los códigos de error son los de
[Contratos de identidad](contratos-identidad.md#forma-de-respuesta).

**Ninguna operación recibe el propietario:** sale de la sesión. Lo de otra
persona responde `NO_ENCONTRADO`.

## 1. Registros · `features/registros/acciones.ts`

Una vista sobre las tablas de cada categoría
([ADR-0009](adr/0009-un-solo-modelo-de-datos.md)). El detalle de cada una está en
sus contratos: [publicaciones](contratos-publicaciones.md),
[formación, experiencia, proyectos e idiomas](contratos-entrega2.md) y
[productos](contratos-entrega5.md).

| Campo de `RegistroVista` | Nota |
|---|---|
| `id`, `codigo` | El código (`CV-3F0A`) sale del id: no se guarda |
| `clase` | Tabla en la que vive; se usa para ligar soportes y recordatorios |
| `tipo`, `familia` | Clave del catálogo y una de las cinco familias de pantalla |
| `titulo`, `anio`, `campos` | Todo texto. Listas y opciones múltiples, un valor por línea |
| `estado` | `pendiente`, `preparado`, `reportado` o `actualizar` |
| `faltantes` | Lo que CvLAC marca con asterisco |
| `recomendados` | Lo que conviene; `_soporte` si no hay ninguno |
| `padreId`, `hijos` | Una ponencia va dentro de su evento |
| `evidencias`, `reportadoEn`, `creadoEn`, `actualizadoEn` | |

| Operación | Entrada | Notas |
|---|---|---|
| `listarRegistros()` | | Del cambio más reciente al más antiguo |
| `obtenerRegistro`, `eliminarRegistro` | `{ id }` | Borrar incluye lo que contiene y sus archivos |
| `crearRegistro` | `{ tipo, campos }` | En lo que va dentro de otro, `campos.dentro` es el nombre del evento: usa el propio que coincida o lo crea |
| `actualizarRegistro` | `{ id, campos }` | Lo ausente no cambia; lo vacío se borra. Sin cambios no escribe |
| `marcarReportado`, `deshacerReporte` | `{ id }` | |
| `importarRegistros` | `{ filas }` (1 a 200) | Todas o ninguna. Errores en `filas.<N>.campos.<clave>` |

Los errores de validación llegan como `campos.<clave>`.

## 2. Soportes · `features/evidencias`

El contrato es el de [Entrega 3](contratos-entrega3.md): `prepararSubida`, `PUT`
directo al almacenamiento y `confirmarSubida`. Además:

- `moverEvidencia(id, { registroTipo, registroId })` lo pasa a otro registro.
- `GET /api/evidencias/{id}` lo descarga; con `?ver=1` lo muestra en la página.

`vista.ts` da la forma plana que usan las pantallas.

## 3. Recordatorios · `features/recordatorios`

El contrato es el de [Entrega 3](contratos-entrega3.md), con un campo más:
`motivo` (`soporte`, `campos`, `reporte` o nada). El recordatorio se completa solo
cuando eso ocurre en su registro.

## 4. Excel

| Ruta o función | Qué hace |
|---|---|
| `GET /api/registros/exportar` | Libro con los registros propios |
| `GET /api/registros/plantilla` | Plantilla vacía |
| `features/excel/importacion.ts` | Reconoce columnas y tipos en el navegador. `falta` dice qué pedir antes de guardar cada fila |
