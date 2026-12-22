# Bot de carga a CvLAC

Juan entregó el 2026-12-20 `cvlac_bot`, unos scripts de Python con Playwright
fechados el 2026-11-25, para cargar en CvLAC lo que se prepara en Trayecta. Esta
página explica qué es, cómo se conecta con Trayecta y qué falta.

## Qué es

**No es una API.** El bot controla un Google Chrome del equipo de la persona por
el puerto de depuración (9333 por defecto, perfil `~/.cvlac-chrome`). La persona
abre ese Chrome con `login.py` y escribe ella misma su contraseña de CvLAC. Los
scripts se conectan a esa ventana y llenan los formularios.

Su flujo es siempre el mismo:

1. Revisar duplicados en el listado de CvLAC.
2. Llenar el formulario sin guardar.
3. Mostrar los valores y guardar solo con la aprobación de la persona.
4. Verificar el detalle y el listado.

| Cubre | Estado según el propio bot |
|---|---|
| Evento científico con una presentación de trabajo | Probado |
| Evento científico con un póster | Sin probar: hacer siempre la prueba sin guardar |
| Integrantes e instituciones del evento | Probado (un script por cada uno) |
| Desarrollos web | Probado con decenas de registros y sus PDF |
| Artículos y patentes | Solo un procedimiento escrito, sin script |

## Por qué no corre dentro de Trayecta

- **La sesión no sale del navegador.** Según el bot, la sesión de CvLAC no se
  puede pasar a otro navegador: las cookies de afinidad del balanceador la dan
  por caducada. Además, CvLAC admite una sola sesión por persona.
- **No guardamos contraseñas de CvLAC.** Correrlo en el servidor (Vercel)
  exigiría guardarlas. Eso choca con la regla del propio bot, con
  [seguridad.md](seguridad.md) y con la Ley 1581.
- **Falta permiso para automatizar.** No se ha confirmado que MinCiencias
  permita la carga automática. Antes de ofrecerlo en el piloto, que lo revise
  alguien de la universidad.

## Cómo se conectan (decisión de Juan, 2026-12-20)

**Trayecta prepara y el bot carga desde el equipo de la persona.** En la ficha
de un evento científico, «Descargar para el bot» baja el JSON que lee
`eventos/crear_evento.py`. Trayecta no entra a CvLAC ni conoce la contraseña.

Pasos para la persona:

1. Llenar el evento y sus productos en Trayecta.
2. En la ficha del evento, pulsar «Descargar para el bot».
3. Resolver los pendientes que muestra la pantalla. Van también en el bloque
   `_trayecta` del archivo.
4. En la carpeta del bot, abrir la sesión:
   `python3 login.py "nombres" DOCUMENTO`
5. Probar sin guardar:
   `python3 eventos/crear_evento.py evento-….json`
6. Revisar lo que muestra y guardar:
   `python3 eventos/crear_evento.py evento-….json --guardar`
7. Agregar los integrantes con `eventos/integrante.py` y otras instituciones con
   `eventos/institucion.py`. Terminar con `eventos/verificar.py`.
8. Marcar el evento como reportado en Trayecta.

### Traducción a los códigos del bot

| Trayecta | JSON del bot |
|---|---|
| Nombre del evento | `nombre`, con rayas y comillas tipográficas cambiadas: CvLAC guarda en Latin-1 |
| Tipo de evento | `tipo`: Congreso `CG`, Seminario `SE`, Simposio `SI`, Encuentro `EN`, Taller `TA`, Otro `OT` |
| Ámbito | `ambito`: Nacional `N`, Internacional `I` |
| Ciudad | `ciudad` con los códigos de país, departamento y municipio. Solo se conocen Bogotá y Cali; las demás quedan pendientes |
| Fechas de inicio y fin | `inicio`, `fin` |
| Tu rol | `roles`: Organizador `OR`, Ponente magistral `PM`, Ponente `PO`, Asistente `AS`, Compilador `CM`, Traductor `TR` |
| Institución y tipo de participación | `institucion_por_resolver` con el rol (gestionadora `GS`, patrocinadora `PT`) y el texto a buscar. CvLAC la elige por códigos (macro y sede) que Trayecta no conoce: siempre queda pendiente |
| Primera presentación o póster | `producto`. En la presentación, el subtipo: Ponencia `2J6`, Conferencia `2J2`, Comunicación `2J1`, Otro `2J9`. Idioma `ES` y país `COL` son los únicos códigos conocidos |
| Otros integrantes | `integrantes_por_resolver`: se agregan después con `integrante.py` y su código de CvLAC |

**Lo que Trayecta no sabe traducir no se inventa:** el JSON lo omite y queda en
`_trayecta.pendientes`. Mientras haya pendientes el bot no guarda el evento: le
falta un dato obligatorio o un código.

El bot carga un solo producto al crear el evento. El resto queda como aviso para
cargarlo a mano en CvLAC, igual que el capítulo de memoria, las palabras clave,
las áreas y los reconocimientos.

## Desarrollos web (2026-12-20)

En la ficha de un desarrollo web, «Descargar para el bot» baja una lista con una
entrada para `desarrollos_web/datos.json`, el archivo que lee
`desarrollos_web/bot.py`. Ese bot trabaja por lotes: carga todos los productos de
`datos.json` donde figura la persona, con un `config.json` por cuenta.

| Trayecta | JSON del bot |
|---|---|
| Nombre del producto | `nombre` (Latin-1) y `key`, tres palabras de más de dos letras en mayúscula (`PLATAFORMA_FICTICIA_GUIA`) |
| Año de la fecha de presentación | `anio` |
| Medio de verificación | `url` |
| Los nueve textos largos | `s`, en el orden del bot: público, formato, género, integración del usuario, wireframe, lineamientos, referentes, características técnicas y estructura narrativa. Un texto vacío deja `""` en su lugar y queda pendiente |
| Autores | `autores` vacío: siempre pendiente. Trayecta no guarda autores de divulgación y el bot solo carga lo que lleva el nombre de la cuenta |
| Certificación de alianza y wireframe | `soporte` y `wireframe` vacíos: siempre pendientes. Son rutas a los PDF en el equipo de la persona |

Lo que el bot toma de `config.json` vale para **toda la cuenta**. Va en
`_trayecta.config` para copiarlo allí:

- `cuenta.mes` (sin cero inicial) y `cuenta.proyecto`, desde la fecha y el
  proyecto. Si varios desarrollos tienen otro mes o proyecto, hay que cargarlos
  por grupos: el aviso lo recuerda.
- `ciudad` con el texto que el bot comprueba (`contiene`): solo Bogotá y Cali.
- `publico`: solo Juvenil `JV` y Adulto `AD`. Otro público queda pendiente.
- `fijos`: género Argumental `AR`, tipo Página web `PW`, componente Soporte web
  `SW` y circulación con cobertura nacional `CN`. Solo se propone si se conocen
  los cuatro, porque reemplaza entero el valor del bot. Un valor sin código
  queda pendiente; uno vacío avisa qué pondrá el bot.

El bot no marca el enfoque diferencial: si está marcado en Trayecta, un aviso lo
recuerda.

Pasos: añadir la entrada a `desarrollos_web/datos.json`, copiar
`_trayecta.config` en `config.json`, resolver los pendientes y probar sin
guardar con `python3 desarrollos_web/bot.py llenar CLAVE`. Después, `guardar
CLAVE` y `auditar`, porque el bot advierte que CvLAC a veces cruza los PDF.

## Lo que el bot aportó al catálogo

Sus códigos dieron opciones que las capturas no mostraban
([referencia-cvlac.md](referencia-cvlac.md#evento-científico)):

- Tipo de evento y tipo de participación de la institución: ahora son listas
  cerradas.
- Subtipo de la presentación: lista cerrada.
- La presentación y el póster se llenan en el mismo formulario del evento:
  subtipo, fecha, idioma, país y, en el póster, lugar.
- Los coautores se vinculan al evento como integrantes, no a cada producto.

Ningún entorno tenía productos el 2026-12-20, así que el cambio no afectó datos.

## Cuidados con el bot

- **Autoría y permiso (confirmado por Juan el 2026-12-21):** el bot lo escribió
  una investigadora, y MinCiencias permite la carga automática en CvLAC.
- **No va en este repositorio**, que es público. Para publicarlo en otro, falta
  que su autora diga con qué licencia.
- `ver.py` y las capturas guardan páginas completas de CvLAC en `explorar/` y
  `capturas_*`. Llevan datos personales: no se versionan ni se comparten.
- Mientras el Chrome del bot está abierto, cualquier programa del equipo puede
  usar ese puerto con la sesión abierta. Al terminar, se cierra la ventana.
- El propio bot cuenta que una vez guardó el PDF de un producto en otro. Después
  de subir archivos hay que correr `auditar`.

## Pendiente

- Probar la exportación de punta a punta con un evento real, en una cuenta de
  CvLAC de prueba o con la aprobación de quien carga.
- Más tipos: artículos (el bot solo tiene un procedimiento escrito).
- Desarrollos web: conocer más códigos de público, género, tipo, componente y
  circulación para proponer `config.json` completo en más casos.
- Guardar en Trayecta los códigos de ciudad, institución y coautores, para
  reducir los pendientes.
