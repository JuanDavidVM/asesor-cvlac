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
  `<input type="month">`) y no pueden ser futuras.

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
