# ADR-0006: Publicaciones de la portada y rol de administrador

**Fecha:** 2026-12-22 · **Estado:** aceptada; cambiada el mismo día en quién nombra a los administradores

## Contexto

La portada muestra fotos de eventos y artículos. Alguien debe poder publicarlos sin tocar código, y no cualquiera.

## Decisión

- Administra quien está en la tabla `administrador`. El primero se pone desde la base ([cómo](../publicar.md#el-primer-administrador)); los demás los nombra un administrador en la app. Se lee en cada operación.
- También vale el rol `admin` de `neon_auth."user".role`, que la app lee y nunca escribe: ese esquema lo gestiona Neon.
- Nadie se quita a sí mismo, y a quien se puso desde la base solo se le quita desde allí. Así siempre queda alguien. Los cambios van de a uno, con un candado.
- Las publicaciones viven en la tabla `destacado`. La portada las lee sin sesión y nunca dice quién publicó.
- Las imágenes se reducen en el navegador; el servidor valida el formato y quita los metadatos, incluida la ubicación.
- Publicar exige marcar que quienes aparecen lo autorizaron.

## Consecuencias

- Quitar el rol surte efecto de inmediato.
- Hay que decidir quién será el primero antes de desplegar.
- Un administrador ve el correo de los demás administradores, para reconocerlos.
