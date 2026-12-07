# Contratos de la trayectoria para Frontend

Operaciones de registros, evidencias, recordatorios y Excel. Las Server Actions
viven en `src/features/<modulo>/acciones.ts`; lo que mueve archivos va por rutas
de API. La forma de respuesta, los códigos de error y su estado HTTP son los de
[Contratos de identidad](contratos-identidad.md#forma-de-respuesta).

**Ninguna operación recibe el propietario.** Sale de la sesión. Un `usuarioId`
o `investigadorId` enviado por el navegador se ignora. Un recurso de otra
persona responde `NO_ENCONTRADO`.

---

## 1. Registros · `features/registros/acciones.ts`

### `RegistroVista`

| Campo | Tipo | Nota |
|---|---|---|
| `id` | `uuid` | |
| `codigo` | `string` | Consecutivo visible, p. ej. `CV-0007` |
| `tipo` | `string` | Clave del catálogo (`art`, `soft`, `pon`, `fa`…) |
| `familia` | `"gnc" \| "dti" \| "asc" \| "frh" \| "per"` | Derivada del tipo |
| `titulo` | `string` | Copia del campo título del tipo |
| `anio` | `number \| null` | Año del primer campo de fecha con valor |
| `campos` | `Record<string,string>` | Solo claves del catálogo, sin vacíos |
| `estado` | `"pendiente" \| "preparado" \| "reportado" \| "actualizar"` | Calculado, no guardado |
| `faltantes` | `{ clave, etiqueta }[]` | `clave = "_soporte"` si falta la evidencia |
| `evidencias` | `number` | Soportes vinculados |
| `reportadoEn` | `string \| null` | ISO 8601 |
| `origen` | `"manual" \| "importado"` | |
| `creadoEn`, `actualizadoEn` | `string` | ISO 8601 |

### Operaciones

| Operación | Entrada | Éxito | Errores propios |
|---|---|---|---|
| `listarRegistros()` | — | `{ registros }`, más recientes primero | — |
| `obtenerRegistro` | `{ id }` | `{ registro }` | `NO_ENCONTRADO` |
| `crearRegistro` | `{ tipo, campos }` | `{ registro }` | `VALIDACION` en `tipo` o `campos.<clave>` |
| `actualizarRegistro` | `{ id, campos }` | `{ registro }` | `VALIDACION`; `CONFLICTO` si se vacía el título |
| `eliminarRegistro` | `{ id }` | `{ eliminado: true }` | `NO_ENCONTRADO` |
| `marcarReportado` | `{ id }` | `{ registro }` en `reportado` | `CONFLICTO` si está `pendiente` |
| `deshacerReporte` | `{ id }` | `{ registro }` con estado recalculado | `NO_ENCONTRADO` |
| `importarRegistros` | `{ filas: { tipo, campos }[] }` (1 a 200) | `{ importados }` | `VALIDACION` en `filas.<N>.campos.<clave>` |

Reglas de `campos`:

- Un campo ausente en `actualizarRegistro` conserva su valor; uno vacío se
  borra. Un campo vacío **no es error**: queda como faltante.
- Cada valor hasta 500 caracteres. Las fechas de tipo «mes» son `AAAA-MM` y no
  pueden ser futuras. El ISSN debe tener el formato `0000-0000`. Un formato
  inválido no impide guardar: el campo aparece como faltante.
- Editar un registro `reportado` lo pasa a `actualizar`.
- La importación es atómica por lote: si una fila falla, no se guarda ninguna
  del lote.

Los tipos, sus campos y su ruta en CvLAC están en
`src/features/registros/catalogo.ts` (26 tipos en 5 familias). La pantalla
**Guía** los muestra.

---

## 2. Evidencias

### `EvidenciaVista`

| Campo | Tipo |
|---|---|
| `id` | `uuid` |
| `nombre` | `string` (limpio) |
| `tipoMime` | `application/pdf`, `image/png` o `image/jpeg` |
| `tamano` | `number` en bytes |
| `clase` | `Producto (PDF)`, `Certificado`, `Acta o lista`, `Documento técnico`, `Imagen` o `Documento` |
| `registroId`, `registroCodigo`, `registroTitulo` | `string \| null` |
| `creadoEn` | ISO 8601 |

### `POST /api/evidencias`

`multipart/form-data` con `archivo` (obligatorio), `registroId` y `clase`
(opcionales).

| Respuesta | HTTP |
|---|---|
| `{ ok: true, datos: { evidencia, recordatoriosCerrados } }` | 201 |
| `VALIDACION`: vacío, más de 4 MB o formato distinto de PDF/PNG/JPEG | 422 |
| `NO_AUTENTICADO` | 401 |
| `NO_ENCONTRADO`: el `registroId` no es propio | 404 |

El formato se decide por la firma de bytes, no por la extensión. Si llega con
`registroId`, se completan los recordatorios con motivo `soporte` de ese
registro.

### `GET /api/evidencias/{id}`

Descarga el archivo propio. Con `?ver=1` se sirve `inline` para la vista
previa. Siempre `Cache-Control: private, no-store`. Uno ajeno responde 404.

### Server Actions · `features/evidencias/acciones.ts`

| Operación | Entrada | Éxito |
|---|---|---|
| `listarEvidencias()` | — | `{ evidencias }` |
| `vincularEvidencia` | `{ id, registroId \| null }` | `{ evidencia, recordatoriosCerrados }` |
| `eliminarEvidencia` | `{ id }` | `{ eliminada: true }` |

---

## 3. Recordatorios · `features/recordatorios/acciones.ts`

### `RecordatorioVista`

`{ id, titulo, nota, fecha (AAAA-MM-DD), motivo, registroId, registroCodigo,
registroTitulo, completadoEn }`

| Operación | Entrada | Regla |
|---|---|---|
| `listarRecordatorios()` | — | |
| `crearRecordatorio` | `{ titulo, fecha, nota?, registroId?, motivo? }` | Título 1–200; nota hasta 1000; `motivo` ∈ `soporte`, `campos`, `reporte` |
| `editarRecordatorio` | `{ id, titulo?, fecha? }` | |
| `posponerRecordatorio` | `{ id, dias? }` | 1–365 días, 7 por defecto |
| `completarRecordatorio` | `{ id }` | |
| `reabrirRecordatorio` | `{ id }` | |
| `eliminarRecordatorio` | `{ id }` | `{ eliminado: true }` |

Todas, salvo listar y eliminar, devuelven `{ recordatorio }`.

```mermaid
stateDiagram-v2
    [*] --> Abierto: crear
    Abierto --> Abierto: posponer / editar
    Abierto --> Hecho: completar
    Abierto --> Hecho: llega el soporte<br/>(motivo «soporte»)
    Hecho --> Abierto: reabrir
    Abierto --> [*]: eliminar
    Hecho --> [*]: eliminar
```

La pantalla agrupa los abiertos en **Vencidos** (fecha anterior a hoy),
**Hoy** y **Próximos**.

---

## 4. Excel

| Ruta | Qué devuelve |
|---|---|
| `GET /api/registros/exportar` | `.xlsx` con formato: código, tipo, familia, título, año, estado, faltantes, evidencias y fecha de actualización |
| `GET /api/registros/plantilla` | `.xlsx` «Mi producción» con las columnas sugeridas, dos filas de ejemplo ficticias y una guía de uso |

La **importación no sube el archivo**. El navegador lo lee con
`leerArchivoDeTabla` (`features/excel/libro.ts`), reconoce las columnas con
`detectarColumnas` y arma las filas con `filasImportables`
(`features/excel/importacion.ts`). Después llama a `importarRegistros` en lotes
de 200.

Columnas que se reconocen por su nombre o su contenido: título, tipo de
producto, ISSN o ISBN, DOI o enlace, fecha o año, ciudad, revista/editorial/evento,
autores, rol o cargo, soporte y notas (`DATOS` en `importacion.ts`). La persona puede corregir cualquier columna antes de importar.

---

## 5. Lo que el Frontend no debe hacer

- Enviar el propietario o confiar en él.
- Calcular el estado o los faltantes por su cuenta: vienen en `RegistroVista`.
- Mostrar «Copiar a CvLAC» mientras `faltantes` no esté vacío.
- Subir el Excel al servidor: se procesa en el navegador.
