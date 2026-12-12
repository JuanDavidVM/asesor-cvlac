# Contrato de perfil para Frontend

Operaciones del perfil del investigador (HU-01) y de sus líneas de
investigación. Son Server Actions de `src/features/perfil/acciones.ts` y
`src/features/lineas/acciones.ts`. La forma de respuesta y los códigos de error
son los de [Contratos de identidad](contratos-identidad.md).

Los campos que vienen de CvLAC siguen sus formularios reales, documentados en
[Referencia de CvLAC](referencia-cvlac.md). Trayecta **no** pide ni guarda los
datos de identificación de CvLAC (documento, nacimiento, datos sensibles).

## Perfil

| Campo | Tipo | Se edita | Regla |
|---|---|---|---|
| `nombre` | texto | No | Viene de la cuenta |
| `correo` | texto | No | Viene de la cuenta |
| `tituloProfesional` | texto o `null` | Sí | Hasta 200 caracteres |
| `areaInvestigacion` | texto o `null` | Sí | Descripción libre, hasta 200 caracteres |
| `institucion` | texto o `null` | Sí | Hasta 200 caracteres |
| `resumen` | texto o `null` | Sí | Hasta 2000 caracteres |
| `nombreCitaciones` | texto o `null` | Sí | «Nombre en citaciones bibliográficas» de CvLAC, hasta 200 |
| `areasConocimiento` | lista de texto | Sí | En orden de relevancia, hasta 10, de hasta 200 caracteres. Lista vacía si no hay |
| `aportes` | texto o `null` | Sí | «Aportes y contribuciones» de CvLAC, hasta 4000 caracteres |
| `enlaces` | objeto | Sí | Redes académicas e identificadores de autor; ver abajo |
| `actualizadoEn` | `Date` o `null` | No | `null` si aún no se ha guardado el perfil |

Todo lo editable es opcional: se puede guardar un perfil incompleto. Se recortan
los espacios de los extremos.

### Enlaces

`enlaces` trae solo los tipos registrados, cada uno con su URL:
`{ orcid: "https://orcid.org/0000-0002-1825-0097", google_scholar: "https://…" }`.

| Grupo | Tipos |
|---|---|
| Redes académicas | `google_scholar`, `researchgate`, `ssrn`, `academia_edu`, `mendeley`, `linkedin`, `repositorio_disciplinar`, `repositorio_institucional` |
| Identificadores de autor | `orcid`, `scopus`, `researcher_id`, `otro_identificador` |

Las etiquetas para pantalla están en `src/features/perfil/enlaces.ts` (`ENLACES`),
que es un módulo puro.

- Cada URL debe empezar por `http://` o `https://`.
- El ORCID se acepta como identificador (`0000-0002-1825-0097`, con o sin
  guiones) o como enlace, y se guarda como `https://orcid.org/…`. Se comprueba
  su dígito de control, así que un ORCID mal copiado se rechaza.

## `consultarPerfil()`

- Éxito: `{ perfil }`. Una cuenta nueva recibe los campos vacíos, no un error.
- `NO_AUTENTICADO` sin sesión o con el correo sin verificar.
- `NO_ENCONTRADO` si la cuenta se borró con la sesión abierta.

## `actualizarPerfil(entrada)`

Recibe un objeto o un `FormData`. **Solo cambia lo que se envía.**

| Lo que se envía | Qué ocurre |
|---|---|
| Campo ausente | Se conserva el valor guardado |
| Texto vacío, solo espacios o `null` | Se borra el valor |
| Texto | Se guarda recortado |
| `areasConocimiento` con valores | Reemplaza la lista completa; se quitan vacíos y repetidos |
| `areasConocimiento` vacía | Se borra la lista |
| `enlaces: { tipo: url }` | Crea o cambia ese enlace; los demás no se tocan |
| `enlaces: { tipo: "" }` o `null` | Quita ese enlace |

Desde un formulario, los enlaces van como claves planas: `enlaces.orcid`,
`enlaces.google_scholar`. Cada área marcada repite la clave `areasConocimiento`.

- Éxito: `{ perfil }` ya actualizado.
- `VALIDACION` con `errores` por campo, o en `errores._general` si no llegó
  ningún dato del perfil. Los errores de un enlace van en `errores["enlaces.orcid"]`.
  Si algo falla, no se guarda nada.
- `NO_AUTENTICADO` y `NO_ENCONTRADO`, como en la consulta.

El propietario sale de la sesión. Un `id` o `usuarioId` enviado por el navegador
se ignora.

Con `useActionState`, React pasa el estado anterior como primer argumento, así
que hay que envolver la operación: `(_, formulario) => actualizarPerfil(formulario)`.

## Líneas de investigación

Cada línea es `{ id, nombre, activa, objeto, creadoEn, actualizadoEn }`. Los tres
campos editables son obligatorios, como en CvLAC.

| Campo | Regla |
|---|---|
| `nombre` | Hasta 300 caracteres |
| `activa` | Booleano, o `"true"`/`"false"` desde un formulario |
| `objeto` | «Objeto o dominio de la línea», hasta 2000 caracteres |

| Operación | Éxito |
|---|---|
| `listarLineas()` | `{ lineas }`, primero las activas y luego en el orden en que se crearon |
| `crearLinea(entrada)` | `{ linea }`. No hace falta haber guardado el perfil |
| `actualizarLinea(id, entrada)` | `{ linea }`. Reemplaza la línea completa |
| `borrarLinea(id)` | `{ borrada: true }`. Definitivo: pedir confirmación en pantalla |

Errores: `NO_AUTENTICADO` sin sesión; `VALIDACION` por campo; `NO_ENCONTRADO` si
el `id` no existe, está mal formado **o es de otra persona**, con la misma
respuesta en los tres casos.

CvLAC pide además palabras clave, áreas de conocimiento y sectores de aplicación
por línea, en pasos posteriores; no están en esta versión.
