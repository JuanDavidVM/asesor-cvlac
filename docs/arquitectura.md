# Arquitectura de Asesor CvLAC

| Pieza | Decisión | Responsabilidad |
|---|---|---|
| Aplicación | Next.js App Router, React, TypeScript | Vistas y operaciones de servidor en un solo proyecto |
| Persistencia | PostgreSQL en Neon y Drizzle, driver `pg` | Consultas, restricciones y migraciones SQL versionadas |
| Identidad | Neon Managed Better Auth (`@neon/auth`), consumida por un puerto de sesión | Cuentas y sesiones |
| Evidencias | Neon Object Storage privado | Archivos descargables con autorización |
| Checklist | Reglas versionadas en el repositorio | Indicar qué falta según el tipo de registro |

```mermaid
flowchart LR
    U[Investigador] --> W[Next.js y React]
    W --> S[Operaciones de servidor]
    S --> A[Neon Auth]
    S --> P[PostgreSQL mediante Drizzle]
    S --> F[Almacenamiento privado]
```

## Estructura prevista

| Ruta | Uso |
|---|---|
| `src/app` | Portada, acceso y rutas del panel |
| `src/features/<modulo>` | Componentes, validaciones y casos de uso del módulo |
| `src/server` | Sesión, base de datos y conexiones con servicios |
| `src/server/db/schema` | **Solo** tablas del esquema `public`. Es lo que lee `drizzle-kit` |
| `src/server/db/neon-auth.ts` | Declaración de `neon_auth.user`, a propósito **fuera** de `schema/` |
| `drizzle` | Migraciones SQL |
| `docs` | Decisiones, operación y plan |

## Modelo inicial

```mermaid
erDiagram
    INVESTIGADOR ||--o{ REGISTRO : posee
    REGISTRO ||--o{ EVIDENCIA : respalda
    INVESTIGADOR ||--o{ RECORDATORIO : programa
    REGISTRO o|--o{ RECORDATORIO : contextualiza
    REGISTRO {
        uuid id PK
        uuid propietario_id FK
        string categoria
        datetime reportado_en
    }
```

Es un modelo conceptual. Cada categoría define sus propios campos.

Las publicaciones e investigaciones viven en una sola tabla, `publicacion`:
columnas comunes más las específicas de cada tipo, opcionales, con restricciones
CHECK para lo obligatorio. Al guardar se exige un mínimo por tipo; el checklist
señala el resto. Se descartaron JSONB, porque la base no validaría los campos, y
una tabla por tipo, por las uniones que añade.

Las reglas del checklist calculan si un registro está incompleto o preparado; viven en `src/features/publicaciones/checklist.ts` y se calculan al leer, no se guardan. La marca de reportado es explícita y manual. Una contribución puede vincularse a un proyecto del mismo propietario. Una evidencia guarda en PostgreSQL su clave de objeto, tipo, tamaño y relación con el registro.

## Frontera con el esquema `neon_auth`

Managed Better Auth crea y mantiene las tablas de identidad en el esquema
`neon_auth`, dentro de la misma base de datos. El repositorio **no versiona ni
modifica** ese esquema: nuestras migraciones solo tocan `public`.

Solo `public.investigador` cruza la frontera, con una clave foránea hacia
`neon_auth.user(id)`; su `id` es ese mismo valor. Las demás tablas de dominio
apuntan a `investigador(id)`. El nombre y el correo no se duplican. El `id` de `neon_auth.user` es el mismo valor que la reclamación
`sub` del JWT de sesión, así que sirve como identificador de propietario real
sin necesidad de sincronizar nada.

Para que `drizzle-kit` no genere DDL contra el esquema gestionado, la
declaración de `neon_auth.user` vive **fuera** de `src/server/db/schema/`.
`schemaFilter: ['public']` por sí solo no lo evita. El detalle y la verificación
están en [ADR-0002](adr/0002-driver-postgresql-y-frontera-neon-auth.md).

En PostgreSQL local, `npm run db:auth-local` crea la parte de `neon_auth.user`
que usamos, para que el esquema local sea fiel al de Neon.

## Puerto de sesión

Las operaciones de servidor no llaman al SDK de identidad directamente:
obtienen el identificador del investigador a través de una función única de
servidor. En producción lee la sesión real de Managed Better Auth; en pruebas se
inyecta una sesión ficticia.

Esto mantiene el proveedor de identidad documentado y permite ejecutar en CI, sin
credenciales de Neon, las pruebas de aislamiento entre dos cuentas. Las reglas de
propiedad viven en la capa de consultas, que es lo que esas pruebas comprueban.

## Driver de base de datos

Se usa `pg` (node-postgres) contra Neon y contra PostgreSQL local, con el mismo
código. Soporta transacciones, necesarias para comprobar propiedad y escribir de
forma atómica. En Neon hay que usar la cadena de conexión del endpoint con
`-pooler`. Consecuencia: la aplicación corre en el runtime de Node, no en edge.
Razones y alternativas descartadas en
[ADR-0002](adr/0002-driver-postgresql-y-frontera-neon-auth.md).

## Guardar una publicación

```mermaid
sequenceDiagram
    actor U as Investigador
    participant N as Next.js
    participant A as Neon Auth
    participant D as Neon Postgres
    U->>N: Enviar formulario
    N->>A: Verificar sesión
    N->>N: Validar campos y determinar propietario
    N->>D: Guardar registro del usuario
    N-->>U: Mostrar resultado y checklist actualizado
```

Cada consulta, cambio y descarga privada verifica al propietario en el servidor. El identificador del propietario se obtiene de la sesión. Las páginas privadas se sirven sin caché compartida. Los enlaces de archivos son temporales y se emiten después de autorizar el acceso.
