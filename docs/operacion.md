# Entornos y operación

| Entorno | Datos | Uso |
|---|---|---|
| Local | Ficticios y credenciales de desarrollo | Implementación |
| Revisión | Rama o proyecto Neon con datos ficticios | Aceptación y revisión cruzada |
| Producción | Proyecto y credenciales dedicados | Datos reales |

El alojamiento web debe soportar Next.js con ejecución en servidor. Elegir el proveedor antes del piloto y colocar la app cerca de la región de Neon. Configurar credenciales solo en el entorno de servidor. Antes de habilitar auth, registrar las URLs válidas de cada entorno en Neon. Antes de habilitar archivos, crear un bucket privado con límites y probar el acceso entre dos cuentas.

Al incorporar Drizzle, versionar el SQL de cada migración. Aplicarla primero en revisión y después en producción como paso explícito de despliegue. Mantener un plan de exportación de PostgreSQL y otro para archivos. Probar cómo recuperar ambos antes del piloto.

En Neon Free, el cómputo de PostgreSQL se duerme por inactividad y despierta con la siguiente consulta. La primera carga puede tardar más. Vigilar las cuotas de base de datos, cómputo y archivos. Los límites del alojamiento web se evalúan por separado. [Descripción del plan Neon](https://neon.com/blog/neon-free-plan-1-gb-per-project).

## Variables de entorno

`.env.example` es la referencia. Copiarlo a `.env.local`, que está en
`.gitignore`. Nunca subir credenciales al repositorio.

| Variable | Obligatoria | Uso |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión a PostgreSQL. En Neon, endpoint con `-pooler`. |
| `TEST_DATABASE_URL` | No | Base de las pruebas de integración. Debe ser distinta de `DATABASE_URL`: las pruebas borran datos. Si falta, esas pruebas se omiten. |
| `NEON_AUTH_BASE_URL` | Desde Etapa 1.2 | URL del servicio Managed Better Auth de la rama. |
| `NEON_AUTH_COOKIE_SECRET` | Desde Etapa 1.2 | Firma de cookies de sesión. Mínimo 32 caracteres, distinto por entorno: `openssl rand -base64 48`. |
| `APP_URL` | No | URL pública de la app, para redirecciones. Por defecto `http://localhost:3000`. |

El esquema de `src/server/env.ts` valida estas variables al primer acceso y
falla con el **nombre** de la variable inválida, nunca con su valor.

## Comandos de base de datos

| Comando | Qué hace |
|---|---|
| `npm run db:verify` | Comprueba conexión, permisos de DDL, si `neon_auth` existe y qué migraciones hay aplicadas. No imprime credenciales. |
| `npm run db:generate` | Genera el SQL de migración a partir del esquema. |
| `npm run db:check` | Revisa que las migraciones no estén corruptas ni en conflicto. |
| `npm run db:migrate` | Aplica las migraciones pendientes. Idempotente. |
| `npm run db:studio` | Abre Drizzle Studio contra `DATABASE_URL`. |
| `npm run db:auth-local` | Solo local: emula `neon_auth.user`. `-- --test` para la base de pruebas. |

## Procedimiento de migración

1. Cambiar el esquema en `src/server/db/schema/`.
2. `npm run db:generate`.
3. **Revisar el SQL generado.** Si menciona `neon_auth`, no aplicarlo: ese
   esquema lo gestiona Managed Better Auth. Ver
   [ADR-0002](adr/0002-driver-postgresql-y-frontera-neon-auth.md).
4. `npm run db:migrate` en la rama de revisión de Neon.
5. `npm run db:verify` para comprobar integridad.
6. Documentar el cambio y abrir el PR con el SQL incluido.
7. Aplicar en producción como paso explícito de despliegue, nunca automático.

Ninguna migración destructiva se aplica sin autorización previa.

## Desarrollo sin credenciales de Neon

Se puede trabajar la capa de datos contra PostgreSQL local:

```
createdb asesor_cvlac_dev
createdb asesor_cvlac_test
# DATABASE_URL y TEST_DATABASE_URL en .env.local apuntando a localhost
npm run db:auth-local
npm run db:auth-local -- --test
npm run db:migrate
npm run db:verify
npm test
```

Las operaciones de identidad sí requieren una rama de Neon con Managed Better
Auth habilitado: es un servicio gestionado y no tiene equivalente local.

## Avisos de seguridad conocidos

`npm audit` reporta avisos `moderate` en `esbuild`, como dependencia transitiva
de `drizzle-kit`. Afectan al servidor de desarrollo de `esbuild`, que no
ejecutamos, y `drizzle-kit` es dependencia de desarrollo: no entra en el bundle
de producción. El arreglo automático propone bajar `drizzle-kit` a 0.18.1, un
salto hacia atrás incompatible. Se acepta el aviso y se revisa cuando
`drizzle-kit` actualice `esbuild`.
