# ADR-0007: El asistente de CvLAC vive en un marcador

**Fecha:** 2026-12-22 · **Estado:** aceptada, en prueba

## Contexto

Pasar datos a CvLAC a mano es el dolor principal. El primer asistente era un programa de Python: pedía instalarlo, usar la terminal y mover archivos. La gente no quiere descargar ni instalar nada.

CvLAC es otro sitio, así que una página web no puede llenarlo desde afuera.

## Opciones

| Opción | Por qué no, o por qué sí |
|---|---|
| Programa de Python | Pide instalar y usar la terminal. Se retiró |
| Un navegador en nuestro servidor | Exigiría recibir la contraseña de CvLAC. Descartada |
| Extensión de Chrome | Cómoda, pero hay que publicarla y agregarla. Queda como opción |
| **Marcador** | Se arrastra una vez, corre en la sesión de la persona y no instala nada |

## Decisión

El marcador es la forma principal y copiar dato por dato es la que siempre funciona. La extensión comparte el mismo código de llenado y aparece solo cuando esté publicada.

## Consecuencias

- Un marcador no se actualiza solo: tras un cambio hay que arrastrarlo otra vez.
- No puede recibir archivos: los PDF los adjunta la persona.
- Si CvLAC cambia sus formularios, se ajusta `marcador/cvlac.js` y se corren las pruebas simuladas.

## Cambio del 2026-12-22

El botón y la extensión comparten ahora todo el bot, no solo el llenado. El botón sigue siendo la forma sin instalar nada; cuando la extensión esté en la tienda, la app la ofrecerá primero porque quita el toque dentro de CvLAC. Lo dicho arriba sobre actualizar y adjuntar PDF quedó superado: ver `docs/asistente-cvlac.md`.
