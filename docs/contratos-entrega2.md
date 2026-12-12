# Contratos de la Entrega 2 para Frontend

Trayectoria académica y profesional. Las operaciones son Server Actions; la
forma de respuesta y los códigos de error son los de
[Contratos de identidad](contratos-identidad.md). Los campos siguen los
formularios reales de CvLAC ([Referencia de CvLAC](referencia-cvlac.md)).

Todas las categorías comparten el mismo comportamiento:

- **Se guarda con un mínimo**; lo demás que CvLAC marca con asterisco lo señala
  el checklist de cada registro, `checklist: { estado, faltantes }`, igual que en
  las publicaciones.
- **Actualizar reemplaza el registro completo.**
- **La marca de reportado** se pone y se quita aparte; editar no la quita.
- **Lo ajeno responde igual que lo inexistente** (`NO_ENCONTRADO`), y el
  propietario sale de la sesión.
- Las fechas de **mes y año** van como `AAAA-MM` (la forma de
  `<input type="month">`) y no pueden ser futuras, salvo el fin previsto de un
  proyecto. Las fechas completas van como `AAAA-MM-DD`.

## 2.1 Formación · `src/features/formacion/acciones.ts`

Una fila por título. `clase` distingue los dos formularios de CvLAC.

| Campo | Regla |
|---|---|
| `clase` | `academica` o `complementaria`. **Para guardar** |
| `titulo` | Título obtenido, hasta 300. **Para guardar** |
| `institucion` | Hasta 300. **Para guardar** |
| `nivel` | Formación, perfeccionamiento o posgrado. Texto libre hasta tener la lista de CvLAC |
| `municipio` | Hasta 120 |
| `intensidadHoraria` | Horas semanales, de 1 a 168 |
| `fechaInicio`, `fechaGraduacion` | `AAAA-MM`. Sin graduación, la formación está en curso. La graduación no puede ser anterior al inicio |
| `programa` | Solo `complementaria`: programa académico |
| `promedio` | Solo `complementaria`: número como `4,3` |
| `tiempoCursado`, `unidadTiempo` | Solo `complementaria`: tiempo que lleva si no ha concluido |
| `palabrasClave`, `areasConocimiento`, `sectoresAplicacion` | Listas ordenadas, como CvLAC las pide tras guardar |

Checklist: obligatorios `nivel`, `institucion`, `municipio`, `titulo`,
`intensidadHoraria` y `fechaInicio`; en `complementaria`, también `programa`.

| Operación | Éxito |
|---|---|
| `listarFormacion()` | `{ formaciones, resumen }`, de la más reciente a la más antigua |
| `consultarFormacion(id)` | `{ formacion }` |
| `crearFormacion(entrada)` | `{ formacion }` |
| `actualizarFormacion(id, entrada)` | `{ formacion }` |
| `marcarFormacionReportada(id, { reportada })` | `{ formacion }` |
| `borrarFormacion(id)` | `{ borrada: true }` |

## 2.2 Experiencia profesional · `src/features/experiencia/acciones.ts`

Una fila por vinculación con una institución.

| Campo | Regla |
|---|---|
| `institucion` | Hasta 300. **Para guardar** |
| `fechaInicio`, `fechaFin` | `AAAA-MM`. El fin no puede ser anterior al inicio |
| `dedicacionHoras` | Entero de 1 a 999 |
| `dedicacionUnidad` | Texto libre hasta tener la lista de CvLAC; CvLAC muestra «Semanales» por defecto (`UNIDAD_PREDETERMINADA` en `tipos.ts`) |
| `esActual` | «¿Es su institución actual?». Booleano, o `"true"`/`"false"`; ausente es «No». **Si es actual, `fechaFin` debe ir vacía** |
| `informacionAdicional` | Hasta 4000 |

Checklist: obligatorios `institucion`, `fechaInicio`, `dedicacionHoras` y
`dedicacionUnidad`. Las actividades de administración, investigación y docencia
que CvLAC pide tras guardar no tienen captura todavía.

| Operación | Éxito |
|---|---|
| `listarExperiencia()` | `{ experiencias, resumen }`: primero la actual, luego de la más reciente a la más antigua |
| `consultarExperiencia(id)` | `{ experiencia }` |
| `crearExperiencia(entrada)` | `{ experiencia }` |
| `actualizarExperiencia(id, entrada)` | `{ experiencia }` |
| `marcarExperienciaReportada(id, { reportada })` | `{ experiencia }` |
| `borrarExperiencia(id)` | `{ borrada: true }` |

## 2.3 Proyectos · `src/features/proyectos/acciones.ts`

Un proyecto con su institución principal, como en el formulario de CvLAC.

| Campo | Regla |
|---|---|
| `titulo` | Hasta 500. **Para guardar** |
| `tipo` | `investigacion_desarrollo`, `investigacion_desarrollo_innovacion`, `extension_responsabilidad_social` o `investigacion_creacion` (nombres en `NOMBRES_TIPO_PROYECTO`) |
| `fechaInicio` | `AAAA-MM`, no futura |
| `fechaFin` | `AAAA-MM`; **puede ser futura** (fin previsto). No anterior al inicio |
| `participacion` | Tu participación. Texto libre hasta tener la lista de CvLAC (p. ej. «Investigador principal») |
| `codigo` | Código SIGP o de la entidad financiadora |
| `financiacion` | `financiado` o `solidario` |
| `fuenteFinanciacion` | `interna` o `externa` |
| `tipoParticipacionInstitucion` | Texto libre (p. ej. «Financiadora») |
| `institucion` | Institución principal |
| `actoNumero`, `actoFecha` | Acto administrativo; la fecha es completa, `AAAA-MM-DD`, no futura |
| `valor` | Valor sin contrapartida en pesos, entero ≥ 0. Acepta «1.500.000» o «1 500 000»; rechaza decimales |
| `resumen` | Hasta 4000 |

Checklist: obligatorios todos menos `codigo` y `resumen`; `resumen` se
recomienda. Integrantes, otras instituciones y productos, que CvLAC pide tras
guardar, no están en esta versión.

| Operación | Éxito |
|---|---|
| `listarProyectos()` | `{ proyectos, resumen }`, del más reciente al más antiguo |
| `consultarProyecto(id)` | `{ proyecto }` |
| `crearProyecto(entrada)` | `{ proyecto }` |
| `actualizarProyecto(id, entrada)` | `{ proyecto }` |
| `marcarProyectoReportado(id, { reportado })` | `{ proyecto }`. Ojo: la clave es `reportado`, en masculino |
| `borrarProyecto(id)` | `{ borrado: true }` |

## 2.4 Aportes e idiomas

### Aportes · en el perfil (`src/features/perfil/acciones.ts`)

Como en CvLAC, los aportes y contribuciones son **un solo texto** de hasta 4000
caracteres, no una lista. Es el campo `aportes` del perfil y sigue sus reglas:
`actualizarPerfil({ aportes })` lo cambia, vacío lo borra y, si no se envía, se
conserva. `consultarPerfil()` lo devuelve (`null` si no hay).

### Idiomas · `src/features/idiomas/acciones.ts`

| Campo | Regla |
|---|---|
| `idioma` | Hasta 60. Texto libre hasta tener la lista de CvLAC. **Una vez por persona**, sin distinguir mayúsculas ni tildes: «Inglés» e «INGLES» son el mismo |
| `lectura`, `escritura`, `habla`, `escucha` | `deficiente`, `aceptable` o `bueno` (nombres en `NOMBRES_NIVEL`) |

Los cinco campos se exigen al guardar, como en CvLAC; por eso un idioma guardado
siempre está `preparado` salvo que se marque como reportado.

Un idioma repetido responde `CONFLICTO` con `errores.idioma`.

| Operación | Éxito |
|---|---|
| `listarIdiomas()` | `{ idiomas, resumen }`, en orden alfabético |
| `consultarIdioma(id)` | `{ idioma }` |
| `crearIdioma(entrada)` | `{ idioma }` |
| `actualizarIdioma(id, entrada)` | `{ idioma }` |
| `marcarIdiomaReportado(id, { reportado })` | `{ idioma }` |
| `borrarIdioma(id)` | `{ borrado: true }` |

