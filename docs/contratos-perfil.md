# Contrato de perfil para Frontend

Operaciones de la Etapa 1.3. Son Server Actions de
`src/features/perfil/acciones.ts`. La forma de respuesta y los códigos de error
son los de [Contratos de identidad](contratos-identidad.md).

## Perfil

| Campo | Tipo | Se edita | Regla |
|---|---|---|---|
| `nombre` | texto | No | Viene de la cuenta |
| `correo` | texto | No | Viene de la cuenta |
| `tituloProfesional` | texto o `null` | Sí | Hasta 200 caracteres |
| `areaInvestigacion` | texto o `null` | Sí | Hasta 200 caracteres |
| `institucion` | texto o `null` | Sí | Hasta 200 caracteres |
| `resumen` | texto o `null` | Sí | Hasta 2000 caracteres |
| `grupo` | texto o `null` | Sí | Clave de un grupo de Unicamacho, o el nombre de otro. Vaciarlo retira el permiso de compartir |
| `nombreCitaciones`, `areasConocimiento`, `aportes`, `enlaces` | | Sí | Como los pide CvLAC. Topes en `features/perfil/limites.ts` |
| `comparteAvanceEn` | `Date` o `null` | No | Se cambia con `compartirAvance` ([contratos de grupos](contratos-grupos.md)) |
| `actualizadoEn` | `Date` o `null` | No | `null` si aún no se ha guardado el perfil |

Los campos editables son opcionales: se puede guardar un perfil
incompleto. Se recortan los espacios de los extremos.

## `consultarPerfil()`

- Éxito: `{ perfil }`. Una cuenta nueva recibe los campos editables en `null`, no
  un error.
- `NO_AUTENTICADO` sin sesión o con el correo sin verificar.
- `NO_ENCONTRADO` si la cuenta se borró con la sesión abierta.

## `actualizarPerfil(entrada)`

Recibe un objeto o un `FormData` con los campos editables.

| Lo que se envía | Qué ocurre |
|---|---|
| Campo ausente | Se conserva el valor guardado |
| Texto vacío, solo espacios o `null` | Se borra el valor |
| Texto | Se guarda recortado |

- Éxito: `{ perfil }` ya actualizado.
- `VALIDACION` con `errores` por campo, o en `errores._general` si no llegó
  ningún campo del perfil. No se guarda nada.
- `NO_AUTENTICADO` y `NO_ENCONTRADO`, como en la consulta.

El propietario sale de la sesión. Un `id` o `usuarioId` enviado por el navegador
se ignora.

Con `useActionState`, React pasa el estado anterior como primer argumento, así
que hay que envolver la operación: `(_, formulario) => actualizarPerfil(formulario)`.
