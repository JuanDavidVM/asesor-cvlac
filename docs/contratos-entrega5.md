# Contratos de la Entrega 5 para Frontend

Ampliación a todo CvLAC. Decisiones de Juan (2026-12-18): incorporar todas las
categorías que faltan, incluido el evento científico como en CvLAC; modelarlas
con un **catálogo genérico**; seguir el orden de uso en la universidad. La forma
de las respuestas es la de [Contratos de identidad](contratos-identidad.md).

## 5.1 Catálogo de productos y evento científico

### Modelo

- Tabla `producto` (migración `0017_producto_catalogo`): `tipo`, `padreId`,
  `titulo`, `anio`, `mes`, `campos` (JSON), `reportadoEn`, fechas.
- El **catálogo** vive en código, en `src/features/productos/catalogo/`. Cada
  tipo declara su nombre, familia, ruta en CvLAC, la etiqueta del título, qué
  campo da la fecha, sus campos y qué productos lleva dentro. Añadir un tipo no
  exige migración.
- Un producto puede ir **dentro de otro** (`padreId`), como una ponencia dentro
  de su evento. La base obliga a que el padre sea de la misma cuenta (clave
  foránea compuesta) y borrar el padre borra lo de dentro.

### Tipos de campo

| Tipo | Valor | En pantalla |
|---|---|---|
| `texto`, `texto_largo` | Texto | Caja o área de texto |
| `lista` | Una opción del catálogo | Desplegable |
| `lista_abierta` | Texto | Caja con sugerencias: lista de CvLAC cuyas opciones no se vieron |
| `varios` | Lista de opciones | Casillas (como los roles del evento) |
| `anio_mes` | `AAAA` o `AAAA-MM` | Mes y año |
| `fecha` | `AAAA-MM-DD` | Fecha; `despuesDe` impide que vaya antes que otra |
| `numero` | Entero | Número |
| `si_no` | Booleano | Casilla |
| `url`, `doi`, `isbn`, `issn` | Texto con formato | Caja; el servidor normaliza DOI, ISBN e ISSN |
| `personas`, `textos` | Lista de textos | Una por línea |

`cvlac: "obligatorio"` marca lo que CvLAC pide con asterisco (de ahí sale el
checklist) y `cvlac: "recomendado"` lo que conviene tener. Para guardar en
Trayecta basta con el título.

### Acciones de `src/features/productos/acciones.ts`

Entrada: `{ tipo, padreId?, titulo, campos }`. Las claves de `campos` que el
tipo no declara se descartan; los vacíos no se guardan. Los errores llegan con
la clave del campo (`ciudad`, no `campos.ciudad`).

| Acción | Respuesta | Errores |
|---|---|---|
| `listarProductos()` | `{ productos, resumen }`; incluye los de dentro (con `padreId`). El resumen cuenta solo los sueltos | — |
| `consultarProducto(id)` | `{ producto, hijos }` | `NO_ENCONTRADO` si no existe o es ajeno |
| `crearProducto(entrada)` | `{ producto }` | `VALIDACION` en `tipo`, `titulo`, cada campo o `padreId` (padre ausente, ajeno o de otro tipo; tipo que no va dentro de nada); `CONFLICTO` al pasar de 2.000 productos |
| `actualizarProducto(id, entrada)` | `{ producto }` | Como crear; `VALIDACION` en `tipo` si se intenta cambiarlo. El padre no cambia |
| `marcarProductoReportado(id, { reportado })` | `{ producto }` | Volver a marcar conserva la fecha |
| `borrarProducto(id)` | `{ borrado: true }` | Borra también lo de dentro |

Cada `producto` trae `checklist` (`estado` y `faltantes`), calculado con el
catálogo. Las evidencias y los recordatorios se ligan con
`registroTipo: "producto"`.

### Evento científico

`evento_cientifico` (familia circulación) con ámbito, ciudad, fechas, roles,
institución y resumen. Dentro: `evento_presentacion`, `evento_poster` y
`evento_capitulo_memoria`. CvLAC abre esos tres después de guardar el evento y
aún no hay captura de ellos: sus campos son los que pedía la ponencia, y la
pantalla lo avisa.

El evento deja de ser un tipo de publicación: `ponencia` ya no se acepta en
`crearPublicacion`. Las columnas de evento de `publicacion` quedan sin uso y se
borrarán en una migración aparte, con autorización.

### Rutas

| Ruta | Para qué |
|---|---|
| `/produccion` | Productos sueltos por familia, con filtro por estado, búsqueda, «Ya lo reporté», abrir y borrar |
| `/produccion/nuevo` | Elegir el tipo por familia; `?tipo=…` abre su formulario; `?tipo=…&padre=…` crea uno dentro de otro, solo si el padre es propio y del tipo correcto |
| `/produccion/[id]` | Formulario con checklist en vivo, productos de dentro con «Añadir…», evidencias y recordatorios |
