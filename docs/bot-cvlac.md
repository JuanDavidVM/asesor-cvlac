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

- **No va en este repositorio**, que es público. Antes de publicarlo en otro,
  confirmar quién lo escribió y con qué licencia.
- `ver.py` y las capturas guardan páginas completas de CvLAC en `explorar/` y
  `capturas_*`. Llevan datos personales: no se versionan ni se comparten.
- Mientras el Chrome del bot está abierto, cualquier programa del equipo puede
  usar ese puerto con la sesión abierta. Al terminar, se cierra la ventana.
- El propio bot cuenta que una vez guardó el PDF de un producto en otro. Después
  de subir archivos hay que correr `auditar`.

## Pendiente

- Probar la exportación de punta a punta con un evento real, en una cuenta de
  CvLAC de prueba o con la aprobación de quien carga.
- Más tipos: desarrollos web (el bot ya los cubre) y artículos (procedimiento
  escrito).
- Guardar en Trayecta los códigos de ciudad, institución y coautores, para
  reducir los pendientes.
