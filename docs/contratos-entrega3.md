# Contratos de la Entrega 3 para Frontend

Evidencias y agenda. Las operaciones son Server Actions; la forma de respuesta y
los códigos de error son los de [Contratos de identidad](contratos-identidad.md).

Decisiones de Juan (2026-12-15):

- **Evidencias:** cada documento pertenece a un registro (publicación, formación,
  experiencia, proyecto o idioma). PDF, JPG o PNG de hasta 5 MB. Se guardan en
  Neon Object Storage privado.
- **Recordatorios:** título, fecha, nota y un registro opcional, visibles en la
  app. El aviso por correo es una etapa aparte, porque necesita un proveedor de
  envío y una tarea programada.

Etapas: 3.1 recordatorios, 3.2 evidencias, 3.3 aviso por correo, 3.4 pantallas.

## Registro ligado

Recordatorios y evidencias se ligan a un registro con dos campos que van juntos:

| Campo | Regla |
|---|---|
| `registroTipo` | `publicacion`, `formacion`, `experiencia`, `proyecto` o `idioma` (`TIPOS_REGISTRO` en `features/comun/registros.ts`) |
| `registroId` | El `id` del registro |

Al leer llega como `registro: { tipo, id, titulo }` o `null`. El `titulo` es el
del registro (en experiencia, la institución; en idiomas, el idioma).

Un registro ajeno, inexistente o de otro tipo se rechaza igual:
`VALIDACION` con `errores.registroId: ["El registro no existe."]`.

## 3.1 Recordatorios · `src/features/recordatorios/acciones.ts`

| Campo | Regla |
|---|---|
| `titulo` | Obligatorio, hasta 200 |
| `fecha` | Obligatoria, `AAAA-MM-DD` (la de `<input type="date">`), entre 1900 y 2100. Puede ser pasada: es un plazo |
| `nota` | Hasta 1000; vacía se guarda como `null` |
| `registroTipo`, `registroId` | Opcionales, juntos; ver arriba |

Cada recordatorio trae `estado`, calculado al leer con la fecha de Colombia:

| Estado | Cuándo |
|---|---|
| `pendiente` | Sin completar y la fecha es hoy o después |
| `vencido` | Sin completar y la fecha ya pasó |
| `completado` | Marcado como hecho; manda sobre los otros dos |

| Operación | Éxito |
|---|---|
| `listarRecordatorios(filtro?)` | `{ recordatorios, resumen }`. Primero vencidos y pendientes, del plazo más cercano al más lejano; después los completados, del más reciente al más antiguo. `resumen` es `{ total, pendiente, vencido, completado }`. Con `filtro = { registroTipo, registroId }`, solo los ligados a ese registro |
| `consultarRecordatorio(id)` | `{ recordatorio }` |
| `crearRecordatorio(entrada)` | `{ recordatorio }` |
| `actualizarRecordatorio(id, entrada)` | `{ recordatorio }`. Reemplaza todo: sin `registroTipo` ni `registroId`, el recordatorio queda sin enlace. Conserva la marca de completado |
| `completarRecordatorio(id, { completado })` | `{ recordatorio }`. Volver a marcar conserva `completadoEn` |
| `borrarRecordatorio(id)` | `{ borrado: true }`. No toca el registro ligado |

Si se borra el registro ligado, el recordatorio se conserva con
`registro: null`.
