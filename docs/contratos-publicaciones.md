# Contrato de publicaciones para Frontend

Operaciones de las etapas 1.4 (HU-02) y 1.5 (HU-10, primera versión). Son Server Actions de
`src/features/publicaciones/acciones.ts`. La forma de respuesta y los códigos de
error son los de [Contratos de identidad](contratos-identidad.md).

Los tipos y las longitudes máximas se pueden importar de
`src/features/publicaciones/tipos.ts`, que es un módulo puro.

## Campos

Comunes a todos los tipos:

| Campo | Obligatorio | Regla |
|---|---|---|
| `tipo` | Sí | Uno de los de la tabla siguiente |
| `titulo` | Sí | Hasta 500 caracteres |
| `anio` | Sí | De 1900 al año actual. Número o texto |
| `mes` | No | De 1 a 12. Junto con el año, no puede ser futuro (hora de Colombia) |
| `autores` | No | Hasta 1000 caracteres |
| `doi` | No | `10.1234/abc`. Se acepta con `https://doi.org/` o `doi:` y se guarda sin ello |
| `url` | No | Solo `http://` o `https://`, hasta 2048 |
| `descripcion` | No | Hasta 4000 caracteres |

Por tipo:

| `tipo` | Obligatorio | Opcionales |
|---|---|---|
| `articulo` | `revista` | `issn`, `volumen`, `numero`, `paginas` |
| `libro` | `editorial` | `isbn`, `ciudad`, `paginas` |
| `capitulo_libro` | `libro` (título del libro) | `editorial`, `isbn`, `ciudad`, `paginas` |
| `ponencia` | `evento` | `institucion`, `ciudad`, `paginas` |
| `investigacion` | `institucion` | `ciudad` |

`issn` tiene la forma `1234-567X`; `isbn`, 10 o 13 dígitos con o sin guiones.
`revista`, `editorial`, `evento` e `institucion` admiten 300 caracteres; `libro`,
500; `ciudad`, 120; `volumen`, `numero` y `paginas`, 50.

Se recortan los espacios. Un opcional vacío se guarda como `null`. Los campos que
no son del tipo elegido se descartan. Los proyectos son de HU-05, Entrega 2.

La respuesta incluye todos los campos, con `null` en los que el tipo no usa, más
`id`, `creadoEn`, `actualizadoEn`, `reportadoEn` (`Date` o `null`) y `checklist`.

## Checklist

Cada publicación trae `checklist: { estado, faltantes }`:

| `estado` | Cuándo |
|---|---|
| `pendiente` | Le falta algún dato recomendado para su tipo |
| `preparado` | Tiene todos los datos recomendados |
| `reportado` | La persona la marcó como ya registrada en CvLAC. Manda sobre los otros dos |

`faltantes` es una lista de `{ campo, etiqueta }`, con la etiqueta lista para
mostrar. Una publicación reportada sigue listando sus faltantes.

| `tipo` | Recomendados |
|---|---|
| `articulo` | `autores`, `mes`, `issn`, `volumen`, `numero`, `paginas` |
| `libro` | `autores`, `isbn`, `ciudad` |
| `capitulo_libro` | `autores`, `editorial`, `isbn`, `paginas` |
| `ponencia` | `autores`, `mes`, `institucion`, `ciudad` |
| `investigacion` | `autores`, `descripcion` |

Las reglas están en `src/features/publicaciones/checklist.ts`, versionadas
(`VERSION_CHECKLIST`). Son una primera versión sin contrastar con los
formularios oficiales de CvLAC.

## Operaciones

| Operación | Éxito |
|---|---|
| `listarPublicaciones()` | `{ publicaciones, resumen }`, de la más reciente a la más antigua. `resumen` es `{ total, pendiente, preparado, reportado }` |
| `consultarPublicacion(id)` | `{ publicacion }` |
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
