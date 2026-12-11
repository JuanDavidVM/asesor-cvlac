# Contrato de publicaciones para Frontend

Operaciones de las etapas 1.4 (HU-02) y 1.5 (HU-10). Son Server Actions de
`src/features/publicaciones/acciones.ts`. La forma de respuesta y los códigos de
error son los de [Contratos de identidad](contratos-identidad.md).

Los campos siguen los formularios reales de CvLAC, documentados en
[Referencia de CvLAC](referencia-cvlac.md). Los tipos, las listas de opciones y
las longitudes se pueden importar de `src/features/publicaciones/tipos.ts`, que
es un módulo puro.

## Qué se exige al guardar

Solo el mínimo, para poder guardar un registro incompleto: `tipo`, `titulo`,
`anio` y el dato que identifica dónde se publicó. Lo demás que CvLAC marca como
obligatorio lo señala el [checklist](#checklist).

| `tipo` | Nombre en CvLAC | Exigido al guardar |
|---|---|---|
| `articulo` | Artículo publicado en revista especializada | `revista` |
| `libro` | Libro completo resultado de investigación | `editorial` |
| `capitulo_libro` | Capítulo en libro resultado de investigación | `libro` (título del libro) |
| `ponencia` | Trabajo presentado en evento científico | `evento` (nombre del evento) |
| `investigacion` | Informe de investigación | Nada más |

Todo lo que llega se valida en su forma aunque sea opcional.

## Campos

Comunes a todos los tipos:

| Campo | Regla |
|---|---|
| `titulo` | Hasta 500 caracteres |
| `anio` | De 1900 al año actual. Número o texto |
| `mes` | De 1 a 12. Junto con el año, no puede ser futuro (hora de Colombia) |
| `coautores` | Lista ordenada, hasta 50, de hasta 200 caracteres. Como CvLAC: «Apellidos, Nombres», incluido el propio investigador en su posición |
| `doi` | `10.1145/1067268`. Se acepta con `https://doi.org/` o `doi:` y se guarda sin ello |
| `url` | Solo `http://` o `https://` |
| `descripcion` | Hasta 4000 caracteres |

Por tipo:

| `tipo` | Campos |
|---|---|
| `articulo` | `tipoArticulo` (`completo` por defecto, `corto`, `revision`, `caso_clinico`), `revista`, `issn`, `volumen`, `fasciculo`, `serie`, `paginaInicial`, `paginaFinal`, `idioma`, `ciudad`, `medioDivulgacion` |
| `libro` | `editorial`, `isbn`, `medioPublicacion` (`editorial_nacional`, `indexado_bci_scopus`, `editorial_internacional`), `disciplinas`, `ciudad` (lugar de publicación), `medioDivulgacion` |
| `capitulo_libro` | `libro`, `editorial`, `isbn`, `paginaInicial`, `paginaFinal`, `numeroPaginas`, `serie`, `edicion`, `disciplinas`, `ciudad`, `medioDivulgacion` |
| `ponencia` | `evento`, `modalidad` (`presentacion`, `poster`, `capitulo_memoria`), `tipoEvento`, `ambito` (`nacional`, `internacional`), `ciudad`, `fechaInicio`, `fechaFin`, `roles`, `institucion` |
| `investigacion` | `proyecto` |

Detalle que CvLAC pide después de guardar, como listas ordenadas por
importancia:

| Lista | Tipos | Límite |
|---|---|---|
| `palabrasClave` | Todos menos `investigacion` | 20, de hasta 100 caracteres |
| `areasConocimiento` | Todos menos `investigacion` | 10, de hasta 200 caracteres |
| `reconocimientos` | `articulo`, `libro`, `ponencia` | 10, de hasta 300 caracteres |

Reglas de forma:

- `paginaInicial` y `paginaFinal`: un número, con hasta tres letras delante
  (`15`, `e1023`). La final no puede ser anterior a la inicial.
- `numeroPaginas`: entero de 1 a 9999.
- `issn`: `1234-567X`. `isbn`: 10 o 13 dígitos con o sin guiones.
- `fechaInicio` y `fechaFin`: `AAAA-MM-DD`. El inicio no puede ser futuro y debe
  caer en `anio` (y en `mes`, si se envía); el fin no puede ser anterior. Si hay
  fin, debe haber inicio.
- `coautores`, `palabrasClave`, `areasConocimiento`, `reconocimientos`,
  `disciplinas` (hasta 10) y `roles` (`organizador`, `ponente_magistral`,
  `ponente`, `asistente`, `compilador_memorias`, `traductor_simultaneo`) son
  listas. Desde un formulario, cada casilla marcada repite la clave en el
  `FormData`. Se quitan vacíos y repetidos; una lista vacía se guarda como `null`.
- `idioma`, `medioDivulgacion` y `tipoEvento` son texto libre: CvLAC los elige de
  listas que aún no están documentadas.

Un opcional vacío se guarda como `null`. Los campos que no son del tipo elegido
se descartan. Los errores de una lista se informan en el campo (`errores.roles`),
no en un elemento.

La respuesta incluye todos los campos, con `null` en los que el tipo no usa, más
`id`, `creadoEn`, `actualizadoEn`, `reportadoEn` (`Date` o `null`) y `checklist`.
`fechaInicio` y `fechaFin` llegan como texto `AAAA-MM-DD`.

## Checklist

Cada publicación trae `checklist: { estado, faltantes }`.

| `estado` | Cuándo |
|---|---|
| `pendiente` | Le falta algún dato que CvLAC marca como obligatorio |
| `preparado` | Tiene todo lo obligatorio; puede faltar algo recomendado |
| `reportado` | La persona la marcó como ya registrada en CvLAC. Manda sobre los otros dos |

`faltantes` es una lista de `{ campo, etiqueta, obligatorio }`: primero los
obligatorios y luego los recomendados. Conviene pintarlos distinto: lo
obligatorio impide cargar el registro en CvLAC, lo recomendado no.

| `tipo` | Obligatorio en CvLAC | Recomendado |
|---|---|---|
| `articulo` | `revista`, `paginaInicial`, `paginaFinal`, `volumen` | `coautores`, `mes`, `issn`, `doi`, `fasciculo` |
| `libro` | `editorial`, `isbn`, `mes`, `disciplinas` | `coautores`, `medioPublicacion` |
| `capitulo_libro` | `libro`, `paginaInicial`, `numeroPaginas`, `mes`, `disciplinas` | `coautores`, `paginaFinal`, `editorial`, `isbn` |
| `ponencia` | `evento`, `ciudad`, `fechaInicio`, `roles`, `institucion` | `coautores`, `modalidad` |
| `investigacion` | — | `coautores`, `mes`, `proyecto` |

Las reglas están en `src/features/publicaciones/checklist.ts`, versión 3.
El libro exige además dos certificaciones como soporte: eso llegará con las
evidencias (Entrega 3).

## Operaciones

| Operación | Éxito |
|---|---|
| `listarPublicaciones()` | `{ publicaciones, resumen }`, de la más reciente a la más antigua. `resumen` es `{ total, pendiente, preparado, reportado }` |
| `consultarPublicacion(id)` | `{ publicacion }` |
| `listarPalabrasClave()` | `{ palabrasClave }`: las ya usadas en las propias publicaciones, sin repetir y en orden alfabético, para sugerirlas. Equivale a las «palabras clave registradas en su currículo» de CvLAC |
| `crearPublicacion(entrada)` | `{ publicacion }` |
| `actualizarPublicacion(id, entrada)` | `{ publicacion }` |
| `marcarPublicacionReportada(id, { reportada })` | `{ publicacion }`. `reportada` es booleano, o `"true"`/`"false"` desde un formulario |
| `borrarPublicacion(id)` | `{ borrada: true }`. Definitivo: pedir confirmación en pantalla |

`entrada` es un objeto o un `FormData`.

**Actualizar reemplaza todo el contenido**, a diferencia del perfil: un opcional
que no se envía queda en `null`. Enviar siempre el formulario completo.

**La marca de reportado es aparte:** editar no la quita, y volver a marcar
conserva la fecha original. Si se corrige algo ya reportado, conviene recordar en
pantalla que hay que corregirlo también en CvLAC.

Errores:

- `NO_AUTENTICADO` sin sesión o con el correo sin verificar.
- `VALIDACION` con `errores` por campo. No se guarda nada.
- `NO_ENCONTRADO` si el `id` no existe, está mal formado **o es de otra persona**.
  Los tres casos responden lo mismo, para no revelar qué existe.

No hace falta haber guardado el perfil para crear publicaciones. El propietario
sale de la sesión; un `propietarioId` enviado por el navegador se ignora.
