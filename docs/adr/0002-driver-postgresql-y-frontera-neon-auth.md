# ADR-0002: Driver de PostgreSQL y frontera con el esquema `neon_auth`

- **Estado:** Aceptada
- **Fecha:** 2026-11-24
- **Autor:** Juan David Vidal Muñoz
- **Contexto de la decisión:** Etapa 1.1 de la Entrega 1

## Contexto

`docs/arquitectura.md` fija PostgreSQL en Neon y Drizzle ORM, pero no nombra el
driver. Neon ofrece dos caminos y la elección tiene consecuencias que no son
reversibles sin reescribir la capa de datos:

| Opción | Transacciones | Probable en local | Notas |
|---|---|---|---|
| `@neondatabase/serverless` con `neon-http` | **No** | No | Pensado para edge runtime. Una consulta HTTP por sentencia. |
| `@neondatabase/serverless` con `neon-serverless` | Sí | No, sin credenciales de Neon | WebSocket. Compatible con `pg.Pool`. |
| `pg` (node-postgres) | Sí | Sí | Protocolo nativo de PostgreSQL. Neon lo soporta. |

Además, Managed Better Auth crea y mantiene el esquema `neon_auth` dentro de la
misma base de datos. Nuestras tablas necesitan apuntar al investigador
propietario, es decir a `neon_auth.user(id)`, pero el repositorio no debe
versionar ni modificar ese esquema.

## Decisión

### 1. Driver: `pg` (node-postgres)

Un único camino de código para PostgreSQL local y para Neon.

- Soporta transacciones, necesarias para comprobar propiedad y escribir de forma
  atómica en la misma operación.
- Permite ejecutar las pruebas de integración y las pruebas obligatorias de
  aislamiento entre dos cuentas contra una base real, sin depender de
  credenciales de Neon.
- En Neon hay que usar la cadena de conexión del endpoint con `-pooler`. Cada
  invocación serverless abre su propio pool; el pooler de Neon es el que evita
  agotar las conexiones del cómputo.
- Los parámetros `sslmode` y `channel_binding` de la cadena que entrega Neon se
  retiran antes de pasarla a `pg`. `pg-connection-string` trata hoy
  `sslmode=require` como `verify-full`, pero avisa de que en pg 9 adoptará la
  semántica de libpq, más débil. La decisión de TLS queda en un único lugar:
  `requiereTls`, con `rejectUnauthorized: true` para todo host remoto.

Consecuencia aceptada: la aplicación queda en el runtime de Node, no en edge.
Si más adelante se necesita edge, habrá que revisar esta decisión y las
operaciones que usan transacciones.

### 2. `neon_auth` queda fuera de las migraciones

Las migraciones solo gestionan el esquema `public`.

`schemaFilter: ['public']` en `drizzle.config.ts` **no es suficiente por sí
solo**. Verificado en la Etapa 1.1: si la tabla `neon_auth.user` se declara
dentro de la carpeta que apunta `schema:`, `drizzle-kit generate` emite

```sql
CREATE SCHEMA "neon_auth";
CREATE TABLE "neon_auth"."user" (...);
```

a pesar del filtro. Aplicar eso contra una rama con Managed Better Auth
habilitado rompe el servicio de identidad.

La regla es por tanto **de ubicación de archivo**:

- `src/server/db/schema/` — solo tablas del esquema `public`. Es lo que lee
  `drizzle-kit`.
- `src/server/db/neon-auth.ts` — declaración de `neon_auth.user`, a propósito
  **fuera** de esa carpeta.

Verificado también en la Etapa 1.1: con la declaración fuera, `drizzle-kit`
sigue generando la clave foránea hacia `neon_auth.user(id)` pero ya no emite DDL
contra el esquema gestionado. Es decir, conservamos el tipado y la integridad
referencial sin tocar lo que es de Neon.

Precisión de la Etapa 1.3: esa clave foránea aparece en la migración como
`REFERENCES "neon_auth"."user"`, y es la única mención admitida del esquema. Solo
la lleva `public.investigador`. Cualquier `CREATE`, `ALTER` o `DROP` sobre
`neon_auth` sigue prohibido. En Neon, la tabla es del rol `neon_auth` y
`neondb_owner` tiene permiso `REFERENCES` sobre ella (verificado el 2026-12-01).

### 3. Los nombres de columna de `neon_auth.user` son camelCase

Verificado el 2026-11-25 contra una rama real con Better Auth 1.7.12:

| Columna | Tipo | Nulo |
|---|---|---|
| `id` | uuid | no, `gen_random_uuid()` |
| `name` | text | **no** |
| `email` | text | no |
| `"emailVerified"` | boolean | no |
| `image` | text | sí |
| `"createdAt"` | timestamptz | no |
| `"updatedAt"` | timestamptz | no |
| `role`, `banned`, `"banReason"`, `"banExpires"` | — | sí |

Better Auth usa identificadores entrecomillados en camelCase, **no** snake_case.
Como `drizzle.config.ts` fija `casing: "snake_case"`, los nombres de estas
columnas van explícitos en `neon-auth.ts`; sin eso, Drizzle generaría
`email_verified` y las consultas fallarían en ejecución, no en compilación.

### 4. Emulación local de `neon_auth`

`npm run db:auth-local` crea en PostgreSQL local la parte de `neon_auth.user`
que usamos, para que el esquema local sea fiel al de Neon y las migraciones con
claves foráneas se puedan aplicar. El script se niega a ejecutarse contra un
host remoto.

### 5. La sesión se consume a través de un puerto

La identidad sigue siendo Managed Better Auth (`@neon/auth`). Pero las
operaciones de servidor no llaman al SDK directamente: obtienen el identificador
del investigador a través de una función de servidor única. En producción esa
función lee la sesión real; en pruebas se inyecta una sesión ficticia.

Motivo: Managed Better Auth es un servicio gestionado que exige una rama de Neon
con auth habilitado, así que no se puede ejecutar en CI ni en una base local. Sin
este puerto, las pruebas obligatorias de aislamiento entre dos cuentas quedarían
bloqueadas. Las reglas de propiedad viven en la capa de consultas, que es
exactamente lo que esas pruebas deben demostrar.

No cambia el proveedor de identidad ni la arquitectura documentada.

## Consecuencias

**Positivas**
- Un solo camino de código para datos, probado de punta a punta en local.
- Las migraciones no pueden dañar el esquema de identidad.
- Permisos y aislamiento quedan verificables en CI sin credenciales.

**Negativas**
- La app queda atada al runtime de Node.
- Hay que recordar la regla de ubicación: una tabla de `neon_auth` declarada
  dentro de `schema/` reintroduce el problema. Queda anotada en `AGENTS.md`.
- La emulación local de `neon_auth.user` puede quedar desalineada si Managed
  Better Auth cambia esa tabla. Revisar al habilitar auth.

## Alternativas descartadas

- **`neon-http`:** sin transacciones. No podemos garantizar atomicidad entre la
  comprobación de propiedad y la escritura.
- **Dos drivers conmutables por variable de entorno:** duplica rutas de código y
  deja una de ellas sin probar.
- **Sin clave foránea hacia `neon_auth.user`:** dejaría registros huérfanos si se
  borra una cuenta, y la integridad dependería solo del código.
