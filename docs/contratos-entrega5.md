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

## 5.2 Resto de la producción bibliográfica

Solo catálogo, sin migración ni acciones nuevas: se crean con `crearProducto` y
se listan en la familia «Producción bibliográfica». Todos van sueltos (no admiten
`padreId`). Campos de [referencia-cvlac.md](referencia-cvlac.md#producción-bibliográfica-demás-tipos).

| `tipo` | Fecha del producto | Obligatorios en CvLAC (checklist) | Soportes |
|---|---|---|---|
| `boletin_divulgativo` | `fechaPublicacion` (fecha completa) | `fechaPublicacion`, `institucion` | — |
| `libro_creacion` | `publicacion` | `publicacion`, `editorial`, `disciplinas` | 2 |
| `libro_divulgacion` | `publicacion` | `publicacion`, `isbn`, `editorial`, `disciplinas` | 1 |
| `libro_formacion` | `publicacion` | `publicacion`, `isbn`, `tipoLibro`, `editorial`, `disciplinas` | 1 |
| `manual_guia` | `publicacion` | `publicacion`, `isbn`, `editorial`, `disciplinas`, `proyecto` | 1 |
| `otra_publicacion_divulgativa` | `publicacion` | `publicacion` | — |
| `otro_articulo` | `publicacion` | `clase`, `paginaInicial`, `paginaFinal`, `publicacion`, `revista`, `volumen` | — |
| `otro_capitulo` | `publicacion` | `paginaInicial`, `numeroPaginas`, `publicacion`, `libro` | — |
| `traduccion` | `publicacion` | `clase`, `publicacion` | — |
| `nota_cientifica` | `publicacion` | `paginaInicial`, `paginaFinal`, `publicacion`, `revista`, `volumen` | — |
| `traduccion_filologica` | `publicacion` | `publicacion`, `isbn`, `editorial`, `disciplinas` | 2 |

- `publicacion` es `anio_mes` (`AAAA` o `AAAA-MM`) y da el año y el mes del
  producto.
- `clase` es una `lista` con las opciones que muestran las capturas (tipo de
  otro artículo, de traducción y de otra publicación divulgativa).
  `medioPublicacion` admite editorial nacional o internacional; solo la
  traducción filológica admite además `indexado_bci_scopus`.
- Lugar, medio de divulgación, idioma, ámbito, medio de circulación y tipo de
  libro son `lista_abierta`: las capturas no muestran sus opciones.
- Artículo, capítulo, libro e informe de investigación siguen en Publicaciones.
  «Otro libro publicado» no está: CvLAC ya no deja crearlo y pide reclasificar
  lo antiguo.
- Las referencias en revistas y en libros que CvLAC abre tras guardar algunos
  libros no se modelan todavía: no hay captura.

## 5.3 Formación y evaluación

Solo catálogo, sin migración ni acciones nuevas: se crean con `crearProducto`,
van sueltos y se listan en las familias «Actividades de formación» y
«Actividades como evaluador». Campos de
[referencia-cvlac.md](referencia-cvlac.md#actividades-de-formación). Ninguno
pide soportes.

| `tipo` | Fecha del producto | Obligatorios en CvLAC (checklist) |
|---|---|---|
| `trabajo_dirigido` | `fechaInicio` (año y mes) | `fechaInicio`, `institucion`, `programaAcademico` |
| `curso_corta_duracion` | `fecha` | `fecha` |
| `asesoria_ondas` | `fechaInicio` (fecha completa) | `institucion`, `ciudad`, `fechaInicio` |
| `jurado_trabajo_grado` | `fecha` | `fecha`, `institucion`, `programaAcademico` |
| `par_evaluador` | `fecha` | `parEvaluadorDe`, `fecha` |
| `comite_evaluacion` | `fecha` | `fecha` |

- `fecha` es `anio_mes` (`AAAA` o `AAAA-MM`), como las listas de año y mes de
  CvLAC.
- Nuevo en el motor: un campo `anio_mes` también admite `despuesDe`. El fin no
  puede ir antes del inicio, comparando con la precisión que tengan los dos:
  `2023` como fin de `2023-08` es válido; `2022-12` no.
- Listas cerradas, con las opciones de las capturas: `tipoTrabajo` del trabajo
  dirigido (seis tipos), `nivelPrograma` del curso (cuatro) y `tipoComite` del
  comité (siete). El resto de listas va como `lista_abierta`.
- Institución, programa académico, ciudad e institución financiadora son texto:
  en CvLAC se eligen con su buscador.
- `orientados` (trabajo dirigido) son las personas que CvLAC pide en «Registrar
  personas»; `codirectores` y los coautores de jurado y comité, lo que pide al
  guardar. Jurado y comité añaden `sectores` y `comunidades`.
- Par evaluador no tiene nombre en CvLAC: el título solo sirve para
  reconocerlo en Trayecta, y el formulario lo advierte. «Par evaluador
  MinCiencias» no es un producto: depende de las áreas de actuación de Datos
  generales, y la nota del par evaluador lo explica.
- En «Nuevo producto», la tarjeta ya no repite como subtítulo una ruta igual al
  nombre.

## Exportar para el bot de carga (2026-12-20)

Acción `descargarEventoParaBot(id)` de `src/features/productos/acciones.ts`.
Es una lectura: no escribe y no consume cupo.

| Respuesta | Errores |
|---|---|
| `{ archivo, datos, pendientes, avisos }` | `NO_ENCONTRADO` si el evento no existe o es ajeno; `VALIDACION` en `tipo` si no es un evento científico |

- `datos`: el JSON que lee `cvlac_bot/eventos/crear_evento.py`, con un bloque
  `_trayecta` (versión, instrucciones, pendientes y avisos).
- `archivo`: nombre sugerido para guardarlo.
- `pendientes`: `{ campo, mensaje }[]`, lo que falta o no tiene código de CvLAC.
  Sin resolverlos el bot no guarda.
- `avisos`: lo que el bot no carga.

El navegador guarda `datos` como archivo y muestra pendientes y avisos (panel
«Cargarlo en CvLAC con el bot» en `/produccion/[id]`). La traducción de cada
campo está en [bot-cvlac.md](bot-cvlac.md).

**Cambios en el catálogo del evento:**

- `tipoEvento` y `tipoParticipacionInstitucion` pasan a `lista` (`congreso`…
  `otro`; `gestionadora`, `patrocinadora`).
- El evento suma `integrantes` (`personas`). La presentación y el póster dejan
  `coautores`, `url` y `doi`, y suman `fechaPresentacion` y `pais`.
- La presentación suma `subtipo` (`ponencia`, `conferencia`, `comunicacion`,
  `otro`) y el póster, `lugar`.
- El capítulo de memoria no cambia.
