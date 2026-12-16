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
| `AWS_ENDPOINT_URL_S3` | Para evidencias | Endpoint de Neon Object Storage de la rama. |
| `AWS_REGION` | Para evidencias | Región del almacenamiento, como `us-east-1`. |
| `AWS_ACCESS_KEY_ID` | Para evidencias | `token_id` de una credencial con `storage:read` y `storage:write`. |
| `AWS_SECRET_ACCESS_KEY` | Para evidencias | `s3_secret_access_key` de esa credencial. |
| `EVIDENCIAS_BUCKET` | Para evidencias | Nombre del bucket privado, `evidencias`. |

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
3. **Revisar el SQL generado.** Solo se admite `REFERENCES "neon_auth"."user"` en
   la clave foránea de `investigador`. Si hay `CREATE`, `ALTER` o `DROP` sobre
   `neon_auth`, no aplicarlo: ese esquema lo gestiona Managed Better Auth. Ver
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

Las pruebas de perfil y publicaciones aplican ellas mismas las migraciones a la base de
`TEST_DATABASE_URL` y se niegan a correr contra un host remoto. En CI corren
contra un servicio `postgres:17` desechable.

Las operaciones de identidad sí requieren una rama de Neon con Managed Better
Auth habilitado: es un servicio gestionado y no tiene equivalente local.

## Avisos de seguridad conocidos

`npm audit` reporta avisos `moderate` en `esbuild`, como dependencia transitiva
de `drizzle-kit`. Afectan al servidor de desarrollo de `esbuild`, que no
ejecutamos, y `drizzle-kit` es dependencia de desarrollo: no entra en el bundle
de producción. El arreglo automático propone bajar `drizzle-kit` a 0.18.1, un
salto hacia atrás incompatible. Se acepta el aviso y se revisa cuando
`drizzle-kit` actualice `esbuild`.

## Proyecto Neon

| Dato | Valor |
|---|---|
| Proyecto | `asesor-cvlac` (`mute-term-71911477`) |
| Rama | `main` (por defecto) |
| PostgreSQL | 17 |
| Región | `aws-us-east-1` |
| Base de datos | `neondb`, rol `neondb_owner` |
| Identidad | Managed Better Auth (Better Auth 1.7.12), esquema `neon_auth` |

Las cadenas de conexión y los secretos se leen de la consola de Neon y se
guardan en `.env.local`. No se versionan.

La región se eligió por ruta de red desde Colombia y por coincidir con la región
por defecto de Vercel, para que la aplicación quede cerca de la base de datos.

Mientras no haya datos reales, la rama `main` hace de entorno de desarrollo.
Antes del piloto hay que crear una rama de revisión aparte, con datos ficticios,
tal como define la tabla de entornos de este documento. Cada rama de Neon recibe
su propio entorno de identidad aislado, de modo que tendrá su propia
`NEON_AUTH_BASE_URL`.

### Configuración de identidad

| Ajuste | Valor | Nota |
|---|---|---|
| Email y contraseña | Habilitado, con registro abierto | HU-01 y HU-03 |
| Proveedores OAuth | Ninguno | Google venía activo por defecto y se retiró: el backlog no lo pide |
| Verificación de correo | Obligatoria, por código OTP | El proveedor de correo compartido de Neon **no admite enlaces de verificación**, solo códigos. Para enlaces con dominio propio hay que configurar SMTP propio |
| Inicio automático tras verificar | Sí | |
| Revocar sesiones al restablecer contraseña | Sí | Evita que una sesión robada sobreviva al cambio de clave |
| `allow_localhost` | `true` | **Desactivar antes de producción** |
| `trusted_origins` | Vacío | **Registrar la URL real de cada entorno antes del piloto** |

El plugin de organizaciones viene activo por defecto y crea las tablas
`organization`, `member` e `invitation` en `neon_auth`. No está en el alcance de
las entregas 1 y 2; se deja como está porque no interfiere.

### Almacenamiento de evidencias

Bucket **privado** `evidencias` en Neon Object Storage, en la misma rama que la
base: los archivos se ramifican con ella. Cada archivo vive en
`evidencias/<propietario>/<evidencia>`; el nombre original solo está en la base.

- **Credencial:** una por entorno, con `storage:read` y `storage:write`, creada
  en la consola de Neon (Settings → Credentials) y copiada a `.env.local` o al
  alojamiento. No se escribe en el repositorio ni la crea un agente.
- **Verificar:** `npm run evidencias:verificar` sube un PDF ficticio bajo
  `verificacion/`, comprueba firma, tamaño exigido, lectura, listado y descarga,
  y lo borra.
- **Limpiar:** `npm run evidencias:limpiar` retira los archivos sin fila (de
  registros o cuentas borrados). Cada cuenta se limpia sola al subir; esto
  cubre las cuentas que ya no existen. Conviene correrlo antes de medir la cuota.
- **Cuota:** el plan gratuito da 5 GB por proyecto. Con los topes de la app
  (5 MB por archivo, 10 por registro, 100 por cuenta) una cuenta llega a 500 MB.
- **CORS:** el bucket creado por Neon admite cualquier origen. Antes del piloto,
  limitarlo a los dominios de la app con `PutBucketCors`.
- **Vercel:** las integraciones de Neon no copian estas variables; hay que
  añadirlas a mano en el proyecto.

### Correo de verificación

El remitente compartido es `auth@mail.myneon.app`. Para el piloto conviene
configurar un proveedor SMTP propio: mejora la entregabilidad y permite usar
enlaces en vez de códigos.

### Vocabulario de errores del servicio de identidad

Managed Better Auth **no** devuelve los códigos de Better Auth. Normaliza al
vocabulario de Supabase Auth: `snake_case` minúsculo, el de `@supabase/auth-js`,
que es dependencia de `@neon/auth`. La lista completa está en
`node_modules/@supabase/auth-js/dist/module/lib/error-codes.d.ts`.

Observado contra la rama `main` el 2026-11-25 con `npm run auth:verificar -- codigos`:

| Situación provocada | Código | Estado |
|---|---|---|
| Inicio con cuenta inexistente | `invalid_credentials` | 401 |
| Registro con correo mal formado | `email_address_invalid` | 400 |
| Registro con contraseña corta | `weak_password` | 400 |
| Verificación con código inválido | `validation_failed` | 400 |
| Restablecimiento con código inválido | `validation_failed` | 400 |

Dos cosas que conviene recordar:

- La cuenta inexistente responde `invalid_credentials`, no `user_not_found`: el
  propio servicio ya evita la enumeración de cuentas.
- `validation_failed` es genérico y es lo que llega por un código OTP inválido,
  así que no se puede decidir solo por el código. `aErrorApp` recibe el contexto
  de la operación para desambiguarlo.

Si el servicio cambia de vocabulario, `npm run auth:verificar -- codigos` lo
detecta: imprime el código real de cada fallo. El respaldo por estado HTTP de
`src/server/auth/errores.ts` evita que un código desconocido se convierta en un
error 500 mientras se actualiza la tabla.
