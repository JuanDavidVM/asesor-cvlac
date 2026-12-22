# Arquitectura de Asesor CvLAC (Trayecta)

**Última actualización:** 2026-12-22

## 1. Vista general

| Pieza | Decisión | Responsabilidad |
|---|---|---|
| Aplicación | Next.js 16 App Router, React 19, TypeScript estricto | Pantallas, Server Actions y rutas de API en un solo proyecto |
| Persistencia | PostgreSQL 17 en Neon, Drizzle ORM, driver `pg` | Consultas, restricciones y migraciones SQL versionadas |
| Identidad | Neon Managed Better Auth (`@neon/auth`) detrás de un puerto de sesión | Cuentas, verificación por código y sesiones |
| Evidencias | Neon Object Storage, hasta 5 MB por archivo, con enlaces firmados | Soportes privados ([ADR-0009](adr/0009-un-solo-modelo-de-datos.md)) |
| Grupos y semilleros | GrupLAC y la página de Unicamacho, guardados en la base | Fichas, requisitos y comparación ([ADR-0011](adr/0011-grupos-desde-gruplac.md)) |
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
    G[GrupLAC<br/>página pública] -. cada lunes .-> T
    I -. sube su hoja .-> X[[Excel / CSV]]
    X --> T
```

El servidor de Trayecta **no** entra a CvLAC. Prepara cada registro en su orden y la
persona lo copia, o lo llena el bot en su propio navegador y sesión; ella guarda. De
MinCiencias solo se leen páginas públicas de GrupLAC.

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
| `src/app/(privado)` | Pantallas con sesión: inicio, registros, importar, copiar, guía, perfil, cuenta, portada y seguimiento |
| `src/app/api` | `auth`, vista y descarga de evidencias, imágenes de la portada, exportación y plantilla de Excel |
| `src/components/ui.tsx` | Piezas compartidas de interfaz |
| `src/features/auth` | Registro, verificación, acceso y recuperación |
| `src/features/perfil` | Perfil del investigador |
| `src/features/registros` | La vista única: catálogo unido, conversión, estado e importación |
| `src/features/{publicaciones,formacion,experiencia,proyectos,idiomas,lineas,productos}` | Reglas, validación y consultas de cada categoría |
| `src/features/cuenta` | Autorización de datos, copia y borrado (Ley 1581) |
| `src/features/evidencias` | Subida, vínculo, descarga y borrado de soportes |
| `src/features/recordatorios` | Recordatorios y su cierre automático |
| `src/features/excel` | Lectura y escritura de `.xlsx`/`.csv`, detección de columnas |
| `src/features/destacados` | Publicaciones de la portada ([ADR-0006](adr/0006-publicaciones-y-rol-de-administrador.md)) |
| `src/features/grupos` | Grupos, semilleros, requisitos de MinCiencias y comparación ([contratos](contratos-grupos.md)) |
| `src/features/seguimiento` | Lo único que lee otra cuenta, y solo con permiso ([ADR-0010](adr/0010-seguimiento-con-permiso.md)) |
| `src/features/cvlac` | Lo que se lleva a CvLAC y el botón ya armado ([Llevar a CvLAC](asistente-cvlac.md)) |
| `src/features/asistente` | Responder preguntas, con reglas o con un modelo ([ADR-0008](adr/0008-asistente-de-preguntas-con-varios-modelos.md)) |
| `marcador`, `extension` | El bot que corre dentro de CvLAC, y su empaque como extensión |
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
    INVESTIGADOR ||--o{ PUBLICACION : posee
    INVESTIGADOR ||--o{ FORMACION : posee
    INVESTIGADOR ||--o{ EXPERIENCIA : posee
    INVESTIGADOR ||--o{ PROYECTO : posee
    INVESTIGADOR ||--o{ IDIOMA : posee
    INVESTIGADOR ||--o{ LINEA_INVESTIGACION : posee
    INVESTIGADOR ||--o{ PRODUCTO : posee
    INVESTIGADOR ||--o{ ENLACE_ACADEMICO : posee
    INVESTIGADOR ||--o{ AUTORIZACION_DATOS : otorga
    INVESTIGADOR |o--o{ DESTACADO : publica
    PRODUCTO |o--o{ PRODUCTO : contiene
    EVIDENCIA }o--|| REGISTRO : "respalda exactamente uno"
    RECORDATORIO }o--o| REGISTRO : "puede referirse a uno"

    GRUPO {
        varchar clave "sin relación: es público"
        jsonb datos "leídos de GrupLAC"
    }
    SEMILLERO {
        varchar clave
        varchar grupo "clave, o vacío"
    }
    REGISTRO {
        nota no_es_tabla "cualquiera de las anteriores, salvo línea"
    }
    PRODUCTO {
        varchar tipo "clave del catálogo"
        uuid padre_id "la ponencia, en su evento"
        varchar titulo
        jsonb campos
        timestamptz reportado_en
    }
    EVIDENCIA {
        varchar clave "archivo en Neon Object Storage"
        timestamptz confirmada_en
    }
    RECORDATORIO {
        date fecha
        smallint aviso_dias "correo"
        varchar motivo "soporte, campos, reporte"
        timestamptz completado_en
    }
```

- `neon_auth` lo gestiona Managed Better Auth. Las migraciones solo tocan
  `public` ([ADR-0002](adr/0002-driver-postgresql-y-frontera-neon-auth.md)).
- `features/registros` reúne esas tablas en una sola lista para las pantallas y
  escribe con los casos de uso de cada una
  ([ADR-0009](adr/0009-un-solo-modelo-de-datos.md)).
- Borrar un registro borra sus evidencias; los recordatorios se conservan sin
  enlace. Borrar la cuenta borra todo.
- El **estado no se guarda**: sale del checklist y de las fechas.

```mermaid
flowchart LR
    P[Pantallas, Excel,<br/>asistente y bot] --> R[features/registros<br/>una vista, un catálogo]
    R --> C1[publicaciones]
    R --> C2[formación, experiencia,<br/>proyectos, idiomas, líneas]
    R --> C3[productos: 65 tipos]
    C1 & C2 & C3 --> DB[(PostgreSQL)]
    P --> E[evidencias] --> S[(Neon Object Storage)]
    E --> DB
    P --> A[recordatorios] --> DB
    A --> M[Avisos por correo]
```

## 5. Ciclo de vida de un registro

```mermaid
stateDiagram-v2
    [*] --> Pendiente: crear o importar
    Pendiente --> Preparado: tiene lo que CvLAC exige
    Preparado --> Pendiente: se borra un dato exigido
    Preparado --> Reportado: «Ya está en CvLAC»
    Reportado --> Actualizar: se edita después
    Actualizar --> Reportado: se vuelve a marcar
    Reportado --> Preparado: deshacer
```

| Estado | Regla |
|---|---|
| `pendiente` | Falta un campo que CvLAC marca con asterisco |
| `preparado` | No falta nada exigido. El soporte se recomienda, no bloquea |
| `reportado` | La persona confirmó que ya está en CvLAC |
| `actualizar` | Cambió después de marcarlo |

## 6. Flujos principales

### Completar un registro hasta dejarlo listo

```mermaid
sequenceDiagram
    actor U as Investigador
    participant P as Pantalla Registros
    participant S as Servidor
    participant D as PostgreSQL
    participant A as Object Storage
    U->>P: Clic en un faltante desde Inicio
    P->>P: Abre el registro con el campo enfocado
    U->>P: Escribe y guarda
    P->>S: actualizarRegistro({ id, campos })
    S->>S: Sesión da el propietario y valida con el catálogo
    S->>D: UPDATE ... WHERE id AND propietario_id
    S-->>P: Registro con estado y faltantes recalculados
    U->>P: Sube el soporte
    P->>S: prepararSubida
    S-->>P: URL firmada
    P->>A: PUT del archivo
    P->>S: confirmarSubida
    S->>A: Comprueba tamaño y firma de bytes
    S->>D: Confirma la evidencia
    S->>D: Completa recordatorios con motivo «soporte»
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
        S->>D: INSERT en una transacción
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

### Preguntar

```mermaid
flowchart LR
    Q[Pregunta] --> R{¿La entienden<br/>las reglas?}
    R -- Sí --> A[Respuesta con sus datos y botones]
    R -- No --> M{¿Hay modelo<br/>configurado?}
    M -- No --> N[Dice qué sí sabe]
    M -- Sí --> L[Modelo: títulos y estados, sin correo ni archivos]
    L --> V[Se valida y se enlaza solo lo propio] --> A
    L -- falla --> N
```

## 7. Seguridad

```mermaid
flowchart LR
    R[Petición] --> G{¿Sesión válida y<br/>correo verificado?}
    G -- No --> E401[NO_AUTENTICADO]
    G -- Sí --> O[usuarioId = sesión.sub]
    O --> Q[Consulta con<br/>WHERE propietario_id = usuarioId]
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
- El rol de administrador se lee de la base en cada operación; la app nunca lo escribe.
- Lo de otra cuenta solo se lee en `features/seguimiento`: exige rol de administrador **y** el permiso de esa persona.
- El asistente de CvLAC no ve la contraseña ni presiona Guardar. Lo que devuelve solo propone: la persona confirma.
- Las respuestas de un modelo se validan y nunca ejecutan cambios.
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
