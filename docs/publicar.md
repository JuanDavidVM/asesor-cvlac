# Publicar Trayecta

Paso a paso para llevar esta versión a `https://asesor-cvlac.vercel.app`. El detalle de
cada servicio está en [Operación](operacion.md).

## Qué cambia frente a lo que ves en tu equipo

| En tu equipo | En producción |
|---|---|
| Entra solo como «Ana Ficticia» | Cada persona inicia sesión con su cuenta |
| Registros, integrantes y publicaciones de ejemplo | La base real: empieza con lo que cada quien tenga |
| Soportes en una carpeta | Neon Object Storage |
| Círculo negro «N» abajo a la izquierda | No existe: es de la herramienta de desarrollo |

El modo de presentación solo se activa con `TRAYECTA_DEMO=1`, **y** en desarrollo, **y** con
una base local. En producción no funciona aunque alguien ponga la variable: se comprobó
corriendo la versión de producción con ella puesta.

Los grupos y semilleros sí son reales y salen desde el primer día.

## Antes

| Qué | Quién |
|---|---|
| Aprobar el SQL de `0019`, `0020`, `0021` y `0022`. Solo añaden | Juan |
| Aprobar el texto nuevo de `/privacidad` | Quien revise la política |
| Revisar y aprobar el PR, con la CI en verde | Juan |

## Pasos

El orden importa: **fusionar publica**, y el código nuevo lee tablas nuevas.

1. **Variables en Vercel** (Settings, Environment Variables, Production). Además de las que
   ya están: `RESPONSABLE_DATOS` y `CONTACTO_DATOS`. No pongas `TRAYECTA_DEMO` ni
   `TRAYECTA_ALMACEN_LOCAL`.
2. **Copia de seguridad.** Instantánea manual en Neon, rama `main`.
3. **Migraciones**, primero en `revision` y luego en `main`:

   ```
   npm run db:migrate
   ```

   Usa la `DATABASE_URL` que tenga la terminal, o la de `.env.local` si no hay otra. Mira
   cuál es antes de correrlo.
4. **Revisión automática.** Guarda las variables de producción en `.env.produccion` (Git lo
   ignora) y corre:

   ```
   npm run produccion:revisar
   ```

   Solo lee. Dice qué falta, sin mostrar claves. Sigue cuando diga «Lista para publicar».
5. **Fusionar el PR.** Vercel publica solo.
6. **Primer administrador**, en el editor SQL de Neon, rama `main`
   ([abajo](#el-primer-administrador)).
7. **Comprobar lo publicado:**

   ```
   npm run produccion:revisar -- .env.produccion https://asesor-cvlac.vercel.app
   ```
8. **Recorrido con una cuenta real:** entrar, crear un registro, subir un PDF, abrir
   Seguimiento y borrar lo de prueba.
9. En GitHub, Actions, lanzar **Grupos de investigación** una vez.
10. Borrar `.env.produccion`.

## El primer administrador

La persona crea su cuenta y verifica su correo. Después, en Neon:

```sql
with persona as (
  select id from neon_auth."user"
  where lower(email) = lower('correo@uniajc.edu.co') and "emailVerified"
), perfil as (
  insert into investigador (id) select id from persona on conflict do nothing
)
insert into administrador (usuario_id, fijo)
select id, true from persona
on conflict (usuario_id) do update set fijo = true
returning usuario_id;
```

Si no devuelve ninguna fila, ese correo no tiene cuenta verificada.

A los demás los nombra esa persona en la app: **Seguimiento, Administran, Agregar
administrador**. Un administrador puede agregar y quitar a otros, pero nadie se quita a sí
mismo ni quita a quien se puso desde la base. Para quitar a uno de esos:

```sql
delete from administrador
where usuario_id = (select id from neon_auth."user" where lower(email) = lower('correo@uniajc.edu.co'));
```

## Si algo sale mal

| Problema | Qué hacer |
|---|---|
| Las pantallas privadas fallan | Falta una migración: paso 3 |
| La versión nueva tiene un error | En Vercel, Deployments, vuelve a la anterior (Instant Rollback). Funciona con las tablas nuevas puestas |
| Se dañaron datos | [Respaldos y recuperación](operacion.md#respaldos-y-recuperación) |

## Después

- **El bot.** Muestra «En prueba» hasta comprobarlo en el CvLAC real. Cuando alguien
  recorra un artículo, un evento y un desarrollo web comparando cada campo, pon
  `TRAYECTA_BOT_PROBADO=1` en Vercel y vuelve a desplegar.
- **La extensión.** [Cómo subirla a la tienda](tienda-chrome.md), con los textos listos.
- **Dominio propio.** Hay que cambiar `APP_URL`, los orígenes de Neon Auth, el CORS del
  almacenamiento y volver a armar la extensión.
