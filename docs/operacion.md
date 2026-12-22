# Entornos y operación

| Entorno | Datos | Uso |
|---|---|---|
| Local | Ficticios; `.env.local` apunta a la rama `revision` de Neon | Implementación |
| Revisión | Rama `revision` de Neon (`br-fragrant-darkness-bbofxej5`), datos ficticios | Desarrollo local, aceptación y primera aplicación de cada migración |
| Producción | Rama `main` de Neon y `https://asesor-cvlac.vercel.app` | Datos reales |

La app se publica en Vercel (decisión de Juan, 2026-12-16), cerca de la región de Neon; ver [Despliegue en Vercel](#despliegue-en-vercel). Configurar credenciales solo en el entorno de servidor. Antes de habilitar auth, registrar las URLs válidas de cada entorno en Neon. Antes de habilitar archivos, crear un bucket privado con límites y probar el acceso entre dos cuentas.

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
| `BREVO_API_KEY` | Para avisos | Clave de API de Brevo para correo transaccional. |
| `CORREO_REMITENTE` | Para avisos | Dirección remitente verificada en Brevo. |
| `CORREO_REMITENTE_NOMBRE` | No | Nombre del remitente. Por defecto `Trayecta`. |
| `RESPONSABLE_DATOS` | Antes del piloto | Quién es el responsable del tratamiento, como aparece en `/privacidad`. Va en el entorno y no en el repositorio porque nombra personas. |
| `CONTACTO_DATOS` | Antes del piloto | Correo para consultas y reclamos de datos personales. Sin él, `/privacidad` dice «pendiente de publicar». |

El esquema de `src/server/env.ts` valida estas variables al primer acceso y
falla con el **nombre** de la variable inválida, nunca con su valor.

## Despliegue en Vercel

Proyecto `asesor-cvlac` del equipo «juandavidvm's projects», conectado a
`JuanDavidVM/asesor-cvlac` (creado el 2026-12-16). Cada push a `main` despliega
producción en `https://asesor-cvlac.vercel.app`; cada PR genera una vista previa.
Las funciones corren en `iad1` (Washington), la región por defecto, junto a Neon
`us-east-1`. Node lo fija `engines` en `package.json` (`>=22 <25`): sin el tope,
Vercel tomaría la versión más nueva, que no se ha probado.

Variables de **Producción** (Settings → Environment Variables):

| Variable | Quién la carga | Valor |
|---|---|---|
| `NEON_AUTH_BASE_URL`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `EVIDENCIAS_BUCKET` | Cargadas con el proyecto | Las mismas de `.env.local`: no son secretas |
| `APP_URL` | Cargada con el proyecto | `https://asesor-cvlac.vercel.app`, sin `/` al final |
| `DATABASE_URL` | Juan, como *Sensitive* | La de `.env.local` (rama `main`, con `-pooler`) |
| `NEON_AUTH_COOKIE_SECRET` | Juan, como *Sensitive* | Uno **nuevo**, distinto del local: `openssl rand -base64 48` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Juan, como *Sensitive* | Los de `.env.local`, o mejor una credencial nueva solo para producción |

Las vistas previas (**Preview**) apuntan a la rama `revision`: tienen cargadas
`NEON_AUTH_BASE_URL`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION` y `EVIDENCIAS_BUCKET`
de esa rama, pero no sus credenciales, y en ellas **no se puede iniciar sesión**:
su dirección cambia en cada despliegue y Neon Auth solo admite el comodín como
primera etiqueta (`*.vercel.app`), que confiaría en cualquier app de Vercel. Para
revisar con sesión se usa el entorno local contra `revision`.

Al cambiar una variable hay que volver a desplegar (Deployments → ⋯ →
Redeploy): Vercel no la aplica a lo que ya está publicado.

Hecho al publicar por primera vez (2026-12-16):

- `https://asesor-cvlac.vercel.app` registrado en los orígenes de confianza de
  Neon Auth de la rama `main`. `allow_localhost` se desactivó en `main` el
  mismo día, cuando el desarrollo local pasó a la rama `revision`.
- Variable `APP_URL` de GitHub Actions con esa dirección, para los avisos.
- Protección estándar de Vercel: la dirección de producción es pública y las
  vistas previas piden sesión de Vercel.
- Probado con sesión real: inicio de sesión, las seis pantallas, guardar y
  borrar un proyecto ficticio y subir y borrar una evidencia desde el dominio
  publicado.

## Respaldos y recuperación

Tres capas (Entrega 4, decisión de Juan del 2026-12-16):

| Capa | Cubre | Cómo |
|---|---|---|
| Restauración a un momento (Neon) | Las últimas **6 horas** (ventana del plan gratuito) | Consola de Neon → Backup & restore, o `restore_branch` a un instante. Crea una rama de respaldo con el estado anterior |
| Instantánea manual (Neon) | Un punto concreto; el plan gratuito admite **una** | Antes de cada migración en producción: borrar la anterior y crear otra (Backup & restore → Create snapshot) |
| Respaldo propio cifrado | Días o semanas atrás, base **y** archivos, fuera de Neon | `npm run respaldo`: a diario en GitHub Actions (`.github/workflows/respaldo.yml`, 3:00 de Colombia, se guarda 30 días) y cuando Juan quiera en su equipo |

El respaldo propio lleva la base completa (`pg_dump`, incluido `neon_auth`: correos
y hashes de contraseñas) y todos los objetos del bucket, con un manifiesto de
filas por tabla y huellas SHA-256. Se cifra con AES-256-GCM y una clave derivada
de `RESPALDO_CLAVE`. **Sin esa clave no se puede abrir, tampoco por nosotros**:
guardarla en un gestor de contraseñas. El repositorio es público y cualquiera con
cuenta de GitHub puede descargar el artefacto, pero no descifrarlo. Las filas se
cuentan dentro de la misma instantánea de PostgreSQL que exporta `pg_dump`.

Configuración:

| Dónde | Nombre | Valor |
|---|---|---|
| `.env.local` y secreto de GitHub | `RESPALDO_CLAVE` | La misma en los dos. Al menos 32 caracteres: `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"` |
| Secretos de GitHub | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | La credencial de almacenamiento (solo lectura bastaría) |
| Variable de GitHub | `AWS_ENDPOINT_URL_S3` | El endpoint de almacenamiento de la rama `main` |
| `.env.local`, opcional | `PG_BIN` | Carpeta `bin` de PostgreSQL 17 si `pg_dump` no está en el PATH; en Windows se busca sola en `C:\Program Files\PostgreSQL\17\bin` |

`DATABASE_URL` ya es secreto de GitHub por los avisos. Si cambia la clave, los
respaldos anteriores siguen necesitando la vieja.

### Cómo restaurar

1. Descargar el artefacto (Actions → Respaldo diario → la ejecución → Artifacts)
   o tomar el archivo `.trayecta` del equipo.
2. `npm run respaldo:restaurar -- <archivo>`: descifra y comprueba cada huella.
3. Crear una base **vacía** (una rama nueva de Neon con una base nueva, o un
   proyecto nuevo) y restaurar ahí:
   `RESTAURAR_DATABASE_URL=… npm run respaldo:restaurar -- <archivo> --base`.
   Se niega a restaurar encima de una base con tablas y sobre la de
   `DATABASE_URL`, y compara las filas restauradas con el manifiesto.
4. Archivos: `npm run respaldo:restaurar -- <archivo> --objetos` sube al bucket
   de `AWS_*` los que falten, sin sobrescribir los que ya estén.
5. Cambiar `DATABASE_URL` (Vercel, GitHub y `.env.local`) a la base restaurada y
   volver a desplegar.

Si se restaura en otro proyecto de Neon, las cuentas vuelven como filas de
`neon_auth`, pero el servicio de identidad de ese proyecto es otro: habría que
comprobar el inicio de sesión antes de anunciarlo.

**Prueba de restauración (2026-12-16):** con un archivo ficticio en el bucket,
respaldo contra Neon (21 tablas, 34 filas, 1 archivo, 78,6 KB cifrados);
comprobación con la clave correcta y rechazo con otra; restauración en una base
vacía de una rama temporal (`prueba-restauracion`): las 21 tablas con las mismas
filas; el archivo, borrado antes, volvió al bucket. Restaurar encima de una base
con datos o sobre la de la app se rechazó. El archivo de prueba se borró al
terminar.

**Primer respaldo en GitHub Actions (2026-12-16):** ejecución manual #1 del flujo
«Respaldo diario», en verde en 51 segundos, con los secretos configurados.

## Comandos de base de datos

| Comando | Qué hace |
|---|---|
| `npm run db:verify` | Comprueba conexión, permisos de DDL, si `neon_auth` existe y qué migraciones hay aplicadas. No imprime credenciales. |
| `npm run db:generate` | Genera el SQL de migración a partir del esquema. |
| `npm run db:check` | Revisa que las migraciones no estén corruptas ni en conflicto. |
| `npm run db:migrate` | Aplica las migraciones pendientes. Idempotente. |
| `npm run db:studio` | Abre Drizzle Studio contra `DATABASE_URL`. |
| `npm run db:auth-local` | Solo local: emula `neon_auth.user`. `-- --test` para la base de pruebas. |
| `npm run respaldo` | Respaldo cifrado de la base y del bucket en `respaldos/`. Ver [Respaldos y recuperación](#respaldos-y-recuperación). |
| `npm run respaldo:restaurar -- <archivo>` | Comprueba un respaldo; con `--base` o `--objetos`, lo restaura. |

## Procedimiento de migración

1. Cambiar el esquema en `src/server/db/schema/`.
2. `npm run db:generate`.
3. **Revisar el SQL generado.** Solo se admite `REFERENCES "neon_auth"."user"` en
   la clave foránea de `investigador`. Si hay `CREATE`, `ALTER` o `DROP` sobre
   `neon_auth`, no aplicarlo: ese esquema lo gestiona Managed Better Auth. Ver
   [ADR-0002](adr/0002-driver-postgresql-y-frontera-neon-auth.md).
4. `npm run db:migrate` con `.env.local`, que apunta a la rama `revision`.
5. `npm run db:verify` para comprobar integridad.
6. Documentar el cambio y abrir el PR con el SQL incluido.
7. Antes de aplicarla en producción, crear la instantánea manual de Neon (ver
   [Respaldos y recuperación](#respaldos-y-recuperación)).
8. Aplicar en producción como paso explícito de despliegue, nunca automático:
   `DATABASE_URL=<cadena de main> npm run db:migrate`, con la cadena de la rama
   `main` (consola de Neon → Connect). La variable del comando manda sobre la de
   `.env.local`.

Si el código nuevo lee una tabla nueva en todas las pantallas (como
`autorizacion_datos`, que consulta el layout privado), la migración de `main`
va **antes de fusionar el PR**: fusionar publica en producción, y sin la tabla
las pantallas privadas fallan.

Al revés, si la migración **quita** columnas que el código en producción todavía
lee (como `0018_quitar_columnas_evento`), en `main` va **después** de fusionar el
PR y de que termine el despliegue: el código nuevo ya no las lee y funciona con
y sin ellas; el anterior falla sin ellas.

Ninguna migración destructiva se aplica sin autorización previa.

## Datos personales (Ley 1581)

Decisiones de Juan (2026-12-16): el responsable es el equipo del proyecto (se
puede cambiar después), la autorización se pide con una casilla al crear la
cuenta y con una pantalla para las cuentas que no la tengan, y la app resuelve
por sí misma la copia de los datos y el borrado de la cuenta.

- **Política:** `/privacidad`, pública. Su versión es `VERSION_POLITICA` en
  `src/features/cuenta/politica.ts`. Si cambia lo que se autoriza (finalidades,
  responsable, datos o proveedores), subir la versión: todas las cuentas verán
  de nuevo la pantalla de autorización.
- **Autorización:** tabla `autorizacion_datos` (migración `0016`), una fila por
  cuenta y versión, con el medio (`registro` o `pantalla`) y la fecha. El layout
  privado manda a `/autorizacion` a quien no tenga la de la versión vigente.
- **Copia de los datos:** «Mi cuenta y datos» descarga un JSON con la cuenta, el
  perfil, todos los registros, la lista de evidencias y las autorizaciones, sin
  claves internas del almacenamiento.
- **Borrado:** pide la contraseña y escribir «BORRAR MI CUENTA». Borra la fila
  de `neon_auth.user` (en cascada: sesiones, perfil y registros), después los
  archivos de la cuenta, y cierra la sesión. Si el almacenamiento falla, lo que
  quede lo retira `npm run evidencias:limpiar`. Las copias cifradas lo conservan
  hasta 30 días.
- **Antes del piloto:** cargar `RESPONSABLE_DATOS` y `CONTACTO_DATOS` en Vercel
  (Production) y volver a desplegar. Conviene que la universidad o un abogado
  revise el texto de la política.
- **Prueba (2026-12-16, rama `revision`):** la puerta redirige a una cuenta sin
  autorización y rechaza el envío sin casilla; una cuenta de prueba creada con
  la casilla subió una evidencia, descargó sus datos y se borró: no quedaron
  filas, sesiones ni archivos.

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

### Rama de revisión

`revision` (`br-fragrant-darkness-bbofxej5`) se creó el 2026-12-16 como hija de
`main`, cuando `main` aún no tenía datos de investigadores: solo la cuenta de
Juan, que por eso existe en las dos. Trabajar ahí siempre con datos ficticios.
Hereda de `main` el esquema, la configuración SMTP de Brevo y el bucket privado
`evidencias`, y tiene su propio servicio de identidad:

| Variable de `.env.local` | Valor en `revision` |
|---|---|
| `DATABASE_URL` | Consola de Neon → rama `revision` → Connect → Pooled connection |
| `NEON_AUTH_BASE_URL` | `https://ep-little-pond-bbithc5x.neonauth.c-15.us-east-1.aws.neon.tech/neondb/auth` |
| `AWS_ENDPOINT_URL_S3` | `https://br-fragrant-darkness-bbofxej5.storage.c-15.us-east-1.aws.neon.tech` |

La credencial de almacenamiento de `main` también sirve en `revision`. Una
sesión iniciada contra `main` no vale en `revision`: hay que volver a entrar.
Los flujos de GitHub Actions (avisos y respaldos) siguen apuntando a `main`.

Para empezar de nuevo desde producción: Neon → rama `revision` → Reset from
parent. Eso copia los datos de `main`: hacerlo solo mientras `main` no tenga
datos reales de investigadores.

### Configuración de identidad

| Ajuste | Valor | Nota |
|---|---|---|
| Email y contraseña | Habilitado, con registro abierto | HU-01 y HU-03 |
| Proveedores OAuth | Ninguno | Google venía activo por defecto y se retiró: el backlog no lo pide |
| Verificación de correo | Obligatoria, por código OTP | El proveedor compartido de Neon **no admitía enlaces**, solo códigos, y la app se hizo para códigos. Desde el 2026-12-16 se envía por el SMTP de Brevo ([Correo de verificación](#correo-de-verificación)) |
| Inicio automático tras verificar | Sí | |
| Revocar sesiones al restablecer contraseña | Sí | Evita que una sesión robada sobreviva al cambio de clave |
| `allow_localhost` | `false` en `main`, `true` en `revision` | Desactivado en `main` el 2026-12-16: un inicio de sesión desde `localhost` contra producción responde 403. Para probar en local se usa `revision` |
| `trusted_origins` | `https://asesor-cvlac.vercel.app` | Registrado el 2026-12-16; `revision` lo heredó al crearse |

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
- **CORS:** el navegador solo habla con el bucket para subir: un `PUT` con
  `Content-Type` a la URL firmada. La descarga es una navegación y no pasa por
  CORS. Neon crea los buckets con una regla que admite cualquier origen, método
  y cabecera. Desde el 2026-12-16 la regla del bucket de `main` admite solo
  `https://asesor-cvlac.vercel.app` y `http://localhost:3000`, solo `PUT` y solo
  `content-type`, con 10 minutos de caché en el navegador.
  - **Ver y comprobar:** `npm run evidencias:cors` muestra la regla y hace la
    consulta previa del navegador desde cada origen permitido (debe dar 200) y
    desde uno ajeno (debe dar 403). Sale con error si la regla admite `*`.
  - **Cambiar:** la regla se sustituye entera, así que hay que pasar todos los
    orígenes, también los que ya estaban:
    `AWS_ENDPOINT_URL_S3=<almacenamiento de main> npm run evidencias:cors -- --aplicar --origen https://asesor-cvlac.vercel.app --origen http://localhost:3000`.
    Solo `https`, salvo `http` en el propio equipo, y sin comodines. Al añadir
    un dominio propio a Vercel hay que añadirlo aquí, o las subidas fallarán
    desde él.
  - **Ramas:** la rama `revision` hereda el bucket de `main` y usa su regla; no
    puede cambiarla (Neon responde `NoSuchBucket`). Por eso la regla de `main`
    incluye `localhost`: sin él no se podría subir en local. No abre nada más,
    porque subir exige una URL firmada que el servidor emite tras comprobar
    sesión, y la identidad de `main` rechaza `localhost`.
  - **Prueba (2026-12-16):** con un navegador, la subida firmada respondió 200
    desde la app local (bucket de `revision`) y desde producción (bucket de
    `main`); desde un origen fuera de la regla el navegador la bloqueó. Los
    archivos de prueba se borraron y ambos buckets quedaron vacíos.
- **Vercel:** las integraciones de Neon no copian estas variables; hay que
  añadirlas a mano en el proyecto.

### Avisos de recordatorios por correo

`.github/workflows/avisos.yml` corre cada día a las 12:00 UTC (7:00 en Colombia)
`npm run recordatorios:avisar`, que envía por Brevo los avisos que tocan y solo
imprime cuentas. GitHub puede retrasar unos minutos los flujos programados.

Configuración, una vez:

1. **Brevo:** crear la cuenta, verificar la dirección remitente (Senders &
   IP → Senders) y crear una clave de API (SMTP & API → API Keys). El plan
   gratuito permite 300 correos al día.
2. **GitHub:** en Settings → Secrets and variables → Actions → New repository
   secret. En «Name» va el nombre y en «Secret» el valor:

   | Name | Secret (valor) |
   |---|---|
   | `DATABASE_URL` | La misma cadena que `DATABASE_URL` en `.env.local`: la de la rama `main` con `-pooler` (Neon → Connect → Pooled connection). Empieza por `postgresql://` |
   | `BREVO_API_KEY` | La clave de API de Brevo (SMTP & API → API Keys → Generate). Empieza por `xkeysib-`; no es la clave SMTP (`xsmtpsib-`) |
   | `CORREO_REMITENTE` | Solo la dirección remitente verificada en Brevo, como `avisos@ejemplo.com`, sin nombre ni comillas |

   Cuando la app tenga URL pública, crear en la pestaña «Variables» (no en
   «Secrets») `APP_URL` con esa URL, sin `/` final. Mientras no exista, el
   enlace del correo apunta a `http://localhost:3000`.

   Si Brevo bloquea la clave por IP desconocida (Security → Authorised IPs),
   hay que desactivar ese bloqueo para la API: GitHub Actions cambia de IP en
   cada ejecución.
3. **Probar:** en la pestaña Actions, «Avisos de recordatorios» → Run workflow,
   con «Solo contar» marcado. Desmarcado, envía de verdad.

En local, `npm run recordatorios:avisar -- --simular` cuenta sin enviar ni
marcar y no necesita la clave de Brevo.

Una sola ejecución envía a la vez: el flujo no se solapa y la base además usa un
candado (`pg_try_advisory_xact_lock`). Si el proceso fallara justo después de
enviar y antes de confirmar en la base, ese día podría repetirse un correo: se
prefiere un aviso doble a uno perdido.

### Correo de verificación

Desde el 2026-12-16 los correos de identidad (código de verificación y de
recuperación) salen por el **SMTP de Brevo**, no por el remitente compartido de
Neon. Se configura en la consola de Neon (Auth → Email, rama `main`):

| Campo | Valor |
|---|---|
| Host y puerto | `smtp-relay.brevo.com`, `587` |
| Username | El **Login** SMTP de Brevo (SMTP & API → SMTP), con forma `…@smtp-brevo.com`. No es el host: con el host Brevo responde `535 Authentication failed` |
| Password | Una clave SMTP de Brevo (`xsmtpsib-…`), distinta de la clave de API de los avisos (`xkeysib-…`) |
| Sender | El remitente verificado en Brevo, con el nombre `Trayecta` |

Correo de prueba enviado el 2026-12-16: llegó a la bandeja de entrada de Gmail,
no a spam. Se siguen usando
códigos y no enlaces: la app está hecha para ese flujo.

**Pendiente: remitente institucional.** Hoy el remitente es una dirección
personal de Gmail, que puede caer en spam porque Gmail publica DMARC y el correo
sale por servidores de Brevo. Juan quiere pasarlo a una cuenta institucional
(Microsoft 365). El camino más directo es verificar el dominio de la universidad
en Brevo (registros SPF y DKIM en su DNS, que debe agregar TI) y seguir enviando
por Brevo con esa dirección. Enviar directamente por el SMTP de Microsoft 365
depende de que el inquilino permita autenticación SMTP con usuario y clave, que
Microsoft está retirando: Neon solo admite ese tipo de acceso. El mismo
remitente sirve para los avisos (`CORREO_REMITENTE`).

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

## Trayecta: variables y comandos propios

| Variable | Obligatoria | Uso |
|---|---|---|
| `TRAYECTA_DEMO` | No | `1` activa la presentación local, solo con `next dev` y una base local |
| `TRAYECTA_ALMACEN_LOCAL` | No | Carpeta de los soportes en la presentación. Por defecto `.demo/almacen` |
| `TRAYECTA_IA` | No | Modelos para lo que el asistente no sabe responder, en orden: `claude,gemini`. Sus claves están en `.env.example` |
| `TRAYECTA_EXTENSION_URL` | No | Página de la extensión en la tienda de Chrome |

| Comando | Qué hace |
|---|---|
| `npm run demo:db` y `npm run demo:sembrar` | Base local con datos ficticios. Ana es administradora solo ahí |
| `npm run marcador:armar` | Rearma el marcador de CvLAC tras cambiar sus fuentes |
| `npm run extension:zip -- URL` | Paquete de la extensión para la tienda de Chrome |
| `npm run prueba:marcador` y `npm run prueba:extension` | El bot contra una copia simulada de CvLAC |
| `npm run grupos:actualizar` | Lee los grupos en GrupLAC y los guarda en la base. Con `-- archivo`, rehace los datos de partida |
| `npm run manual` | PDF del manual. Con `-- capturas`, toma otra vez las pantallas de la presentación |
| `npm run demo:sembrar -- integrantes` | Rehace solo los integrantes ficticios del seguimiento |

### Tareas programadas (GitHub Actions)

| Tarea | Cuándo | Necesita |
|---|---|---|
| `avisos.yml` | Cada día, 7:00 de Colombia | `DATABASE_URL`, Brevo |
| `grupos.yml` | Cada lunes, 5:00 de Colombia | `DATABASE_URL` |
| `respaldo.yml` | Cada día | Ver [respaldos](#respaldos-y-recuperación) |

### Publicar esta versión

Paso a paso en [publicar.md](publicar.md). `npm run produccion:revisar` comprueba, sin
cambiar nada, las variables, la base y lo publicado.
