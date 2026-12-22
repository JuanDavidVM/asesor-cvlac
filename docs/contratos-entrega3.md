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
Las pantallas están descritas en [pantallas-entrega3.md](pantallas-entrega3.md).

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
| `avisoDias` | Aviso por correo: `0` (el mismo día), `1`, `3` o `7` días antes; vacío o `null`, sin aviso (`ANTELACIONES_AVISO`, nombres en `NOMBRES_ANTELACION`). Desde la etapa 3.3 |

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

Cada recordatorio trae además `avisoDias` y `avisadoEn` (cuándo salió el aviso,
o `null`).

## 3.2 Evidencias · `src/features/evidencias/acciones.ts`

Cada evidencia pertenece a un registro propio (`registroTipo` y `registroId`
obligatorios). PDF, JPG o PNG, de 1 byte a 5 MB. Topes: 10 por registro y 100
por cuenta, contando las subidas en curso; pasarse responde `CONFLICTO`.

### Subir, en tres pasos

1. `prepararSubida({ registroTipo, registroId, nombre, tipo, tamano })`, con
   `nombre`, `tipo` y `tamano` del `File` elegido. Responde
   `{ id, subida: { url, metodo: "PUT", cabeceras, expiraEn } }`. La URL vale
   5 minutos y solo admite ese tipo y ese tamaño exactos.
2. El navegador sube el archivo directamente al almacenamiento:
   `fetch(subida.url, { method: "PUT", headers: subida.cabeceras, body: archivo })`.
   El archivo no pasa por el servidor de la app.
3. `confirmarSubida(id)` → `{ evidencia }`. El servidor compara el archivo
   guardado con lo declarado (tamaño, tipo y primeros bytes). Si algo no
   coincide, o si no llegó, o pasó más de una hora, borra la subida y responde
   `VALIDACION` con `errores.archivo`; hay que empezar de nuevo. Confirmar dos
   veces devuelve la misma evidencia.

Una subida sin confirmar no se lista, no se consulta ni se descarga, y se retira
sola pasada una hora.

| Campo de `prepararSubida` | Regla |
|---|---|
| `nombre` | Hasta 200, sin `/`, `\` ni caracteres de control. Es el nombre con que se descarga |
| `tipo` | `application/pdf`, `image/jpeg` o `image/png` (`TIPOS_ARCHIVO`) |
| `tamano` | Entero en bytes, de 1 a 5 242 880 (`MAXIMO_BYTES`) |

### Leer, descargar y borrar

| Operación | Éxito |
|---|---|
| `listarEvidencias(filtro?)` | `{ evidencias, bytes }`, de la más reciente a la más antigua; `bytes` es lo que ocupan. Con `{ registroTipo, registroId }`, solo las de ese registro |
| `consultarEvidencia(id)` | `{ evidencia }` |
| `descargarEvidencia(id)` | `{ url }`, válida **un minuto**: pedirla al pulsar «Descargar», no al pintar la lista. Descarga como adjunto con el nombre original |
| `borrarEvidencia(id)` | `{ borrada: true }`. Si el almacenamiento falla, responde error y la evidencia sigue |

Cada `evidencia` es `{ id, nombre, tipo, tamano, registro: { tipo, id, titulo }, creadoEn }`.

Si se borra el registro, se borran sus evidencias. Lo ajeno responde
`NO_ENCONTRADO`, igual que lo inexistente, también al descargar.

## 3.3 Aviso por correo

Decisiones de Juan (2026-12-15): Brevo como proveedor, antelación elegida en cada
recordatorio y envío diario desde GitHub Actions.

- Cada mañana, a las 7:00 de Colombia, `.github/workflows/avisos.yml` ejecuta
  `npm run recordatorios:avisar`.
- Se avisa un recordatorio cuando faltan `avisoDias` días o menos para su fecha,
  sin estar completado ni vencido, y una sola vez (`avisadoEn`). Si el envío se
  retrasa, el aviso sale tarde mientras la fecha no haya pasado.
- Una persona recibe **un correo por ejecución** con todos sus avisos de ese día,
  y solo si su correo está verificado.
- **Cambiar la fecha o la antelación** de un recordatorio ya avisado lo deja
  listo para un aviso nuevo; cambiar el título o la nota, no.
- Si el envío a una persona falla, sus recordatorios quedan sin marcar y se
  reintentan al día siguiente; las demás personas siguen.

No hay operación nueva para el Frontend: el aviso se elige con `avisoDias` en
`crearRecordatorio` y `actualizarRecordatorio`.
