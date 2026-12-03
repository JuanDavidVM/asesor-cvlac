# Guía de trabajo para agentes

Leer primero README, BACKLOG, docs/plan-de-trabajo.md y docs/proceso-de-desarrollo.md. Mantener Next.js, React y TypeScript en una sola aplicación. Colocar pantallas en src/app y la lógica de cada módulo en src/features. Mantener credenciales, sesiones y consultas en módulos de servidor.

Verificar sesión y propiedad en cada operación privada, también en descargas. Usar solo datos ficticios en ejemplos y en revisiones. Revisar el plan y actualizar los documentos relacionados al cambiar un flujo, permiso o decisión. Presentar cada cambio en un PR acotado con pasos para reproducirlo.

## Reglas de datos

Colocar en `src/server/db/schema/` **solo** tablas del esquema `public`: es la
carpeta que lee `drizzle-kit`. La tabla `neon_auth.user` está declarada en
`src/server/db/neon-auth.ts`, fuera de esa carpeta, a propósito. Si se mueve
dentro, `drizzle-kit generate` emite `CREATE SCHEMA "neon_auth"` y
`CREATE TABLE "neon_auth"."user"` incluso con `schemaFilter: ['public']`, y
aplicar esa migración rompe la identidad. Ver
[ADR-0002](docs/adr/0002-driver-postgresql-y-frontera-neon-auth.md).

Revisar el SQL de toda migración generada antes de aplicarla. La única mención
admitida de `neon_auth` es `REFERENCES "neon_auth"."user"` en la clave foránea de
`public.investigador`. Si hay cualquier `CREATE`, `ALTER` o `DROP` sobre ese
esquema, no aplicarla. Las demás tablas apuntan a `investigador(id)`.

No importar `src/server/db/client.ts` desde componentes de cliente: lleva la
guarda `server-only` y rompe el build a propósito. Scripts y pruebas usan
`src/server/db/connection.ts`.

Obtener el identificador del investigador siempre del puerto de sesión del
servidor, nunca de datos enviados por el navegador.

## Publicar cambios

El ruleset de GitHub exige Pull Request en toda rama ya publicada: una rama
`feature/*` acepta un solo `git push -u`. Terminar el cambio en local antes de
publicarlo y no intentar saltar la regla. Ver
[Proceso de desarrollo](docs/proceso-de-desarrollo.md#ramas).

Ninguna migración se aplica en Neon sin la aprobación de Juan.
