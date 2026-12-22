# Llevar registros a CvLAC

**Última actualización:** 2026-12-22 · **Estado:** en prueba. Funciona contra una copia simulada de los formularios; aún no se ha usado en el CvLAC real.

Hay tres formas y ninguna obliga a descargar o instalar algo.

| Forma | Para quién | Qué hace |
|---|---|---|
| **Copiar** | Cualquiera, también en celular | Un dato a la vez, en el orden de CvLAC. En computador se puede dejar en una ventana encima de CvLAC |
| **Marcador «Llenar con Trayecta»** | Computador, Chrome, Edge o Firefox | Se arrastra una vez a la barra de marcadores. Dentro de CvLAC revisa duplicados, llena y comprueba |
| **Extensión** | Computador, Chrome o Edge | El mismo bot, sin tocar nada en CvLAC: arranca solo. Se agrega con un clic desde la tienda de Chrome cuando esté publicada |

## Reglas que ninguna rompe

1. No piden, ven ni guardan la contraseña de CvLAC. Trabajan en la sesión que la persona ya abrió.
2. **Nunca presionan Guardar.** Lo comprueban las pruebas.
3. Antes de llenar, buscan si el producto ya existe.
4. No inventan datos: lo que falta queda señalado.
5. No editan ni borran lo que ya está en CvLAC, y no tocan GrupLAC.
   Desde el panel de preguntas también trabaja: «llena mi CvLAC» o «lleva mi ponencia» lo abre en la misma respuesta.
6. «En CvLAC» solo se marca cuando la persona lo confirma en Trayecta. El servidor comprueba que cada registro sea suyo.

## Cómo funciona el marcador

```mermaid
sequenceDiagram
    actor U as Persona
    participant T as Trayecta
    participant M as Marcador, dentro de CvLAC
    U->>T: Preparar
    T-->>U: Lista en el portapapeles
    U->>M: Toca el marcador
    M->>M: Lee la lista del portapapeles (o se pega)
    M->>M: Busca duplicados en un marco oculto
    M-->>U: No está repetido. Abrir el formulario
    U->>M: Toca otra vez
    M->>M: Llena y marca en verde o ámbar
    U->>U: Revisa y presiona Guardar
    U->>M: Toca otra vez
    M->>M: Comprueba que quedó una sola vez
    M->>T: Abre /copiar?hechos=ids
    U->>T: Marcar en CvLAC
```

- Todo el código va dentro del marcador. No carga nada de otro sitio.
- La lista vive en `sessionStorage` de esa pestaña y se borra al terminar.
- Se llenan artículos, ponencias y demás eventos, y desarrollos web. En los otros tipos la persona toca un campo y luego «Insertar».
- Ciudad, revista e institución se eligen en las ventanas de CvLAC: el marcador señala cuál abrir.

## Mantenerlo

| Archivo | Qué tiene |
|---|---|
| `marcador/marcador.js` | Panel y recorrido del bot, para el botón y la extensión |
| `marcador/cvlac.js` y `marcador/pagina.js` | Cómo se llena cada formulario |
| `extension/fondo.js` | Abre CvLAC o vuelve a la pestaña que ya estaba, y lo que hace el icono |
| `extension/enlace.js` y `extension/puente.js` | Pasan la lista entre CvLAC, la extensión y Trayecta |
| `src/features/cvlac/paquete.ts` | La lista que viaja (formato `trayecta-cvlac`, versión 2) |
| `extension/bot.js` y `src/features/cvlac/marcador.generado.ts` | Resultado. No se editan |

Tras cambiar algo en `marcador/`: `npm run marcador:armar`. Si se olvida, falla `tests/unidad/cvlac.test.ts`.

Pruebas contra la copia simulada (usan Edge; `NAVEGADOR=chrome` para Chrome):

```
npm run prueba:marcador
npm run prueba:extension
```

## Publicar la extensión

Paso a paso, con los textos para pegar, en [tienda-chrome.md](tienda-chrome.md).

Trayecta la ofrece con un aviso a quien use Chrome o Edge en computador, y al agregarla la
reconoce sin recargar. «Ahora no» lo esconde 14 días. Sin `TRAYECTA_EXTENSION_URL` no sale,
salvo en desarrollo, donde explica cómo cargarla desde la carpeta.

## Antes de quitar el aviso «En prueba»

Una persona con CvLAC propio debe recorrer, sin guardar primero, un artículo, una ponencia y un desarrollo web, y comparar cada campo. Entonces, `TRAYECTA_BOT_PROBADO=1` en Vercel quita la nota.

## Un solo toque, una sola pestaña

Un marcador desaparece al cambiar de página, y cada formulario de CvLAC es una
página distinta. Al tocarlo, CvLAC sigue dentro de un marco que ocupa toda la
pestaña: la página de afuera no se mueve y vuelve a poner el panel cada vez que la
de adentro carga. Se ve igual, la dirección se mantiene al día y no se abre ninguna
otra pestaña, salvo las ventanas propias de CvLAC (ciudad, revista, integrantes).

CvLAC lo permite porque responde `X-Frame-Options: SAMEORIGIN` (comprobado en su
página de entrada el 2026-12-22). Si dejara de hacerlo, el bot sigue sin marco y se
toca el botón en cada página.

## Reconocer y actualizar el botón

Una página no puede leer la barra de marcadores. Al tocar el botón dentro de
Trayecta, este se identifica, la pantalla lo marca como comprobado y se abre CvLAC
(`escuchar-boton.tsx`). Si ya estaba abierto, se va a esa pestaña. Si el navegador lo
bloquea, aparece un botón para abrirlo.

Lo guardado en la barra es una copia fija, así que al empezar le pide a Trayecta el
código de hoy (`VERSION_MARCADOR`) y corre ese. Solo hay que arrastrarlo otra vez si
cambia el arranque (`ARRANQUE`, en `scripts/armar-marcador.ts`). Sin la pestaña de
Trayecta abierta corre la copia guardada.

El navegador no permite que un marcador así lleve icono propio: siempre muestra el
globo. El logo solo puede salir con la extensión.

## Hablar con Trayecta

Trayecta abre CvLAC con «Llevar a CvLAC», así que las dos pestañas se conocen y se
escriben con `postMessage`. Trayecta solo atiende a la pestaña que abrió, solo si
está en CvLAC y solo por los registros elegidos; el bot solo escucha a Trayecta.

| El bot pide o avisa | Trayecta responde |
|---|---|
| `codigo` | El código vigente del bot |
| `lista` | Los registros elegidos |
| `archivos` | Los PDF de un desarrollo web, de hasta 2 MB |
| `hecho` | Propone marcarlo «En CvLAC»; la persona confirma |

Hay que dejar abierta la pestaña de Trayecta. Si se cierra, la lista llega por el
portapapeles y los PDF los adjunta la persona.

## Qué hace, frente al bot de Python

| | Bot de Python | Este |
|---|---|---|
| Instalación | Python, Chrome aparte y comandos | Arrastrar un botón |
| Duplicados | Uno por uno | Toda la lista antes de empezar, y otra vez al llenar |
| Artículos | No | Sí |
| PDF de desarrollos web | Sí, con rutas escritas a mano | Sí, desde los soportes de Trayecta |
| Integrantes del evento | Uno por comando, con el código de la persona | De la lista de coautores, por nombre; ante la duda elige la persona |
| Agregar a alguien que no está entre los coautores | Sí, sabiendo su código | La persona, con la ventana ya abierta y el papel marcado |
| Comprobar lo guardado | Muestra la ficha para leerla | Compara los textos y dice cuáles no están |
| Guardar | Lo presiona el bot | Siempre la persona |

## La extensión

Lleva el mismo bot que el botón, así que un arreglo sirve para los dos. Cambia esto:

- «Llevar a CvLAC» abre CvLAC y el bot arranca solo. Si CvLAC ya estaba abierto, usa esa pestaña.
- Aparece solo si hay algo por llevar, en una pestaña, y no en las ventanas propias de CvLAC. Si se cierra, vuelve al tocar su icono o al llevar otra lista.
- No depende de que la pestaña de Trayecta siga abierta. La lista se borra al terminar.
- Todo su código va en el paquete: no descarga nada, como exige la tienda. Se actualiza por la tienda.
- Si están los dos, manda la extensión.

Para probarla sin publicarla: `chrome://extensions`, modo de desarrollador, «Cargar descomprimida» y la carpeta `extension/`. Es solo para el equipo.
