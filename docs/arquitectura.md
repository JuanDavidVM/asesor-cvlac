# Arquitectura de Asesor CvLAC (Trayecta)

**Última actualización:** 2026-12-02

## 1. Vista general

| Pieza | Decisión | Responsabilidad |
|---|---|---|
| Aplicación | Next.js 16 App Router, React 19, TypeScript estricto | Pantallas, Server Actions y rutas de API en un solo proyecto |
| Persistencia | PostgreSQL 17 en Neon, Drizzle ORM, driver `pg` | Consultas, restricciones y migraciones SQL versionadas |
| Identidad | Neon Managed Better Auth (`@neon/auth`) detrás de un puerto de sesión | Cuentas, verificación por código y sesiones |
| Evidencias | Columna `bytea` en PostgreSQL, hasta 4 MB por archivo | Soportes privados con descarga autorizada ([ADR-0003](adr/0003-evidencias-en-postgresql.md)) |
| Excel | Lector y escritor propios de `.xlsx` y `.csv`, sin dependencias | Importar y exportar la producción ([ADR-0004](adr/0004-excel-sin-dependencias.md)) |
| Checklist | Catálogo de tipos versionado en el repositorio | Qué le falta a cada registro y su estado ([ADR-0005](adr/0005-catalogo-de-tipos-y-estado-calculado.md)) |

### Contexto

```mermaid
flowchart LR
    I([Investigador]) -->|navegador| T[Trayecta<br/>Next.js]
    T -->|sesión| A[Neon Managed<br/>Better Auth]
    T -->|SQL por pg| D[(Neon PostgreSQL)]
    A --- D
    I -. copia campo por campo .-> C[CvLAC<br/>MinCiencias]
    I -. sube su hoja .-> X[[Excel / CSV]]
    X --> T
```

Trayecta **no** se conecta con CvLAC ni con MinCiencias. Prepara cada registro en
el orden de CvLAC y la persona lo copia a mano; luego lo marca como reportado.

## 2. Capas

```mermaid
flowchart TB
    subgraph Navegador
        P[Pantallas de cliente<br/>src/app/**.tsx]
        XL[Lectura de Excel<br/>features/excel]
    end
    subgraph Servidor Next.js
        SA[Server Actions<br/>features/*/acciones.ts]
        API[Rutas de API<br/>src/app/api]
        OP[Operaciones<br/>features/*/operaciones.ts<br/>sesión + errores]
        CU[Casos de uso<br/>features/*/casos-de-uso.ts<br/>reglas y consultas por propietario]
        VAL[Validaciones Zod y catálogo]
        SES[Puerto de sesión<br/>server/auth]
        DB[Cliente de base de datos<br/>server/db]
    end
    P --> SA
    P --> API
    XL --> SA
    SA --> OP
    API --> OP
    OP --> SES
    OP --> CU
    CU --> VAL
    CU --> DB
```

| Capa | Archivo tipo | Hace | No hace |
|---|---|---|---|
| Pantalla | `src/app/(privado)/registros/lista.tsx` | Pinta, llama a acciones, maneja estados | Consultas ni reglas de propiedad |
| Acción / API | `features/registros/acciones.ts`, `src/app/api/...` | Punto de entrada; contrato con el Frontend | Lógica de negocio |
| Operación | `features/*/operaciones.ts` | Resuelve sesión, construye el contexto `{ db, usuarioId }`, traduce errores a `Respuesta` | SQL |
| Caso de uso | `features/*/casos-de-uso.ts` | Reglas, transacciones, filtro por propietario | Leer la sesión |
| Validación | `validaciones.ts`, `catalogo.ts` | Forma de la entrada y campos por tipo | Tocar la base |

Toda operación devuelve la misma forma: `{ ok: true, datos }` o
`{ ok: false, codigo, mensaje, errores }`
([contratos de identidad](contratos-identidad.md#forma-de-respuesta)).

## 3. Estructura del código

| Ruta | Uso |
|---|---|
| `src/app/page.tsx` | Entrada: portada pública sin sesión; inicio con sesión |
| `src/app/_portada` | Portada pública (de la maqueta) |
| `src/app/(publico)` | Acceso, crear cuenta, verificar correo, recuperar contraseña |
| `src/app/(privado)` | Pantallas con sesión: inicio, registros, importar, evidencias, recordatorios, trayectoria, copiar, guía, perfil |
| `src/app/api` | `auth`, subida y descarga de evidencias, exportación y plantilla de Excel |
| `src/components/ui.tsx` | Piezas compartidas de interfaz |
| `src/features/auth` | Registro, verificación, acceso y recuperación |
| `src/features/perfil` | Perfil del investigador |
| `src/features/registros` | Catálogo de tipos, checklist, estado, CRUD, reporte e importación |
| `src/features/evidencias` | Subida, vínculo, descarga y borrado de soportes |
| `src/features/recordatorios` | Recordatorios y su cierre automático |
| `src/features/excel` | Lectura y escritura de `.xlsx`/`.csv`, detección de columnas |
| `src/features/comun` | Contexto y dependencias compartidas |
| `src/server/auth` | Puerto de sesión, guardias de ruta, instancia de Neon Auth |
| `src/server/db/schema` | **Solo** tablas de `public`. Es lo que lee `drizzle-kit` |
| `src/server/db/neon-auth.ts` | Declaración de `neon_auth.user`, a propósito **fuera** de `schema/` |
| `drizzle/migrations` | Migraciones SQL |
| `tests/unidad`, `tests/integracion` | Pruebas ([Pruebas](pruebas.md)) |

## 4. Modelo de datos

```mermaid
erDiagram
    NEON_AUTH_USER ||--|| INVESTIGADOR : "mismo id"
    INVESTIGADOR ||--o{ REGISTRO : posee
    INVESTIGADOR ||--o{ EVIDENCIA : posee
    INVESTIGADOR ||--o{ RECORDATORIO : posee
    REGISTRO |o--o{ EVIDENCIA : respalda
    REGISTRO |o--o{ RECORDATORIO : contextualiza

    NEON_AUTH_USER {
        uuid id PK
        text name
        text email
        bool emailVerified
    }
    INVESTIGADOR {
        uuid id PK "FK neon_auth.user"
        varchar titulo_profesional
        varchar area_investigacion
        varchar institucion
        text resumen
        timestamptz actualizado_en
    }
    REGISTRO {
        uuid id PK
        uuid investigador_id FK
        int numero "consecutivo, CV-0007"
        varchar tipo "clave del catálogo"
        varchar titulo
        int anio
        jsonb campos
        timestamptz reportado_en
        bool cambiado_tras_reporte
        varchar origen "manual | importado"
    }
    EVIDENCIA {
        uuid id PK
        uuid investigador_id FK
        uuid registro_id FK "nullable"
        varchar nombre
        varchar tipo_mime
        int tamano
        varchar clase
        bytea contenido
    }
    RECORDATORIO {
        uuid id PK
        uuid investigador_id FK
        uuid registro_id FK "nullable"
        varchar titulo
        text nota
        date fecha
        varchar motivo "soporte | campos | reporte"
        timestamptz completado_en
    }
```

- `neon_auth` lo gestiona Managed Better Auth. Nuestras migraciones solo tocan
  `public` ([ADR-0002](adr/0002-driver-postgresql-y-frontera-neon-auth.md)).
- Borrar un investigador borra en cascada sus registros, evidencias y
  recordatorios. Borrar un registro deja sus evidencias y recordatorios sin
  vincular (`set null`).
- `(investigador_id, numero)` es único: el consecutivo se asigna dentro de una
  transacción que bloquea la fila del investigador.
- El **estado no se guarda**: se calcula con el catálogo, las evidencias y la
  marca de reporte.

## 5. Ciclo de vida de un registro

```mermaid
stateDiagram-v2
    [*] --> Pendiente: crear o importar
    Pendiente --> Preparado: se completan los campos<br/>y llega el soporte
    Preparado --> Pendiente: se borra un campo<br/>o el soporte
    Preparado --> Reportado: «Ya lo pasé a CvLAC»
    Reportado --> Actualizar: se edita después de reportar
    Actualizar --> Reportado: se vuelve a marcar
    Reportado --> Preparado: deshacer reporte<br/>(nada falta)
    Reportado --> Pendiente: deshacer reporte<br/>(algo falta)
    Reportado --> [*]
```

| Estado | Regla |
|---|---|
| `pendiente` | Falta un campo requerido, un campo tiene formato inválido o falta el soporte exigido |
| `preparado` | Nada falta; aparece «Copiar a CvLAC» |
| `reportado` | La persona confirmó que ya está en CvLAC |
| `actualizar` | Cambió después de reportado; CvLAC muestra una versión anterior |

## 6. Flujos principales

### Completar un registro hasta dejarlo listo

```mermaid
sequenceDiagram
    actor U as Investigador
    participant P as Pantalla Registros
    participant S as Servidor
    participant D as PostgreSQL
    U->>P: Clic en un faltante desde Inicio
    P->>P: Abre el registro con el campo enfocado
    U->>P: Escribe y guarda
    P->>S: actualizarRegistro({ id, campos })
    S->>S: Sesión da el propietario y valida con el catálogo
    S->>D: UPDATE ... WHERE id AND investigador_id
    S-->>P: Registro con estado y faltantes recalculados
    U->>P: Sube el soporte
    P->>S: POST /api/evidencias (archivo, registroId)
    S->>S: Valida firma de bytes y tamaño
    S->>D: INSERT evidencia
    S->>D: Completa recordatorios con motivo «soporte»
    S-->>P: 201
    P-->>U: Estado «Preparado» y botón «Copiar a CvLAC»
```

### Importar desde Excel

```mermaid
sequenceDiagram
    actor U as Investigador
    participant B as Navegador
    participant S as Servidor
    participant D as PostgreSQL
    U->>B: Suelta mi-produccion.xlsx
    B->>B: leerArchivoDeTabla (sin subir el archivo)
    B->>B: detectarColumnas por nombre y contenido
    U->>B: Corrige columnas y tipo por defecto
    B->>B: filasImportables
    loop Lotes de hasta 200 filas
        B->>S: importarRegistros({ filas })
        S->>S: Valida cada fila (errores filas.N.campos.x)
        S->>D: INSERT en una transacción con consecutivos
        S-->>B: { importados }
    end
    B-->>U: Resumen e ir a Registros
```

### Copiar a CvLAC

```mermaid
sequenceDiagram
    actor U as Investigador
    participant P as Pantalla Copiar
    participant C as CvLAC
    participant S as Servidor
    P->>U: Registros preparados o por actualizar
    loop Cada campo, en el orden de CvLAC
        U->>P: Copiar
        U->>C: Pegar en el formulario
    end
    U->>P: «Ya lo pasé a CvLAC»
    P->>S: marcarReportado({ id })
    S-->>P: Estado «Reportado»
    P->>U: Siguiente registro
```

## 7. Seguridad

```mermaid
flowchart LR
    R[Petición] --> G{¿Sesión válida y<br/>correo verificado?}
    G -- No --> E401[NO_AUTENTICADO]
    G -- Sí --> O[usuarioId = sesión.sub]
    O --> Q[Consulta con<br/>WHERE investigador_id = usuarioId]
    Q -- 0 filas --> E404[NO_ENCONTRADO]
    Q -- fila propia --> OK[Respuesta]
```

- El propietario sale **solo** de la sesión. Un `usuarioId` enviado por el
  navegador se ignora.
- Un recurso de otra persona responde «no existe», nunca «prohibido», para no
  revelar que existe.
- Las páginas privadas se sirven con `force-dynamic` y las descargas con
  `Cache-Control: private, no-store` y `X-Content-Type-Options: nosniff`.
- Las evidencias se validan por **firma de bytes** (PDF, PNG, JPEG), no por la
  extensión.
- `src/server/db/client.ts` lleva `server-only`: importarlo desde el cliente
  rompe el build a propósito.

## 8. Frontera con `neon_auth`

Managed Better Auth crea y mantiene las tablas de identidad en el esquema
`neon_auth`, dentro de la misma base. Solo `public.investigador` cruza la
frontera con una clave foránea hacia `neon_auth.user(id)`; su `id` es el `sub`
del JWT de sesión. Las demás tablas apuntan a `investigador(id)`.

La declaración de `neon_auth.user` vive fuera de `src/server/db/schema/` porque
`schemaFilter: ['public']` no evita que `drizzle-kit` genere DDL sobre ese
esquema. Detalle en [ADR-0002](adr/0002-driver-postgresql-y-frontera-neon-auth.md).

## 9. Puerto de sesión y driver

Las operaciones obtienen al investigador por una función única de servidor. En
producción lee la sesión real; en pruebas se inyecta una ficticia. Así las
pruebas de aislamiento entre dos cuentas corren sin credenciales de Neon.

Se usa `pg` contra Neon (endpoint `-pooler`) y contra PostgreSQL local con el
mismo código; soporta las transacciones que necesitan el consecutivo y la
importación. La aplicación corre en el runtime de Node.
