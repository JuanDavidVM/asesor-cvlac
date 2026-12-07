# Biblioteca de patrones: Trayecta

> Revisión del 1-dic-2026. Cada patrón sale de una pantalla concreta que vi, no de la portada del sitio. Para A, B y C dice qué se toma y dónde se usa.

## LIDIS (lidis.usbcali.edu.co), recorrido completo

| Sección | Qué hacen | Qué hacemos mejor en Trayecta |
|---|---|---|
| Hero | Badge "Categoría B · Minciencias", titular "LIDIS" enorme, logo en tarjeta con orbes | Badge de categoría real y titular con identidad propia, no solo el nombre |
| Stats | 15+ / 50+ / 5 / 100+ en una barra | Cifras reales (10 grupos: 1 A, 4 B, 4 C) y ninguna inventada |
| Semilleros | Coverflow automático. **Cada semillero tiene micrositio con identidad propia**: PADIA (mascota gato, naranja), DevSeed (retro videojuego), BitMind (azul, suizo) | Cuadrícula visible. Cada semillero o grupo con su color y glifo dentro del sistema azul |
| Objetivos | Tabs verticales en panel azul y tarjeta glass | Pestañas con contenido real |
| Métricas | "Datos en vivo desde Minciencias": KPIs (63 integrantes, 14 activos, 2000, B), buscador, acordeón por tipología con cifras (139 artículos, 26, 7, 34…), barras por tipo y **línea anual 2001–2026 con clic** | Igual de navegable, con jerarquía premium y gráficas que muestran el detalle al pasar el cursor |
| Integrantes | Buscador, filtros Todos / Activos / Inactivos, "Mostrando 14 de 63", tarjetas con iniciales y el director resaltado en ámbar | Cuadrícula de retratos (Chroma Grid y Faculty AI) con estado y rol |
| Ficha de integrante | Avatar con iniciales, nombre, badge Activo, botones CvLAC y GrupLAC; tarjetas de vinculación, dedicación (horas) y fecha; KPIs; producción con buscador y acordeón; cada ítem con tipo, subtipo, título, autores y año | La misma información en un Profile Card con un tratamiento visual premium |
| Noticias | Sección oscura navy, titular serif con *itálica verde*, carrusel con línea de tiempo numerada 01–09 | Sección oscura con serif itálica azul clara y una línea de tiempo que se ve completa |
| Fuente | El GrupLAC crudo (datos básicos, plan estratégico, líneas e integrantes con vinculación, horas y fechas) | Trayecta lo lee en el servidor y lo presenta bien |

## Las 18 referencias: patrones concretos

| Recurso | Pantalla vista | Patrón | Va en |
|---|---|---|---|
| reactbits | Magic Bento | Tarjeta con una pieza viva arriba y título más una línea abajo; borde que se ilumina con el cursor | B, E |
| reactbits | Profile Card | Tarjeta de persona con brillo holográfico, nombre, rol y estado | C (ficha del integrante) |
| reactbits | Chroma Grid | Retratos en escala de grises que recuperan el color con un spotlight | C (integrantes) |
| reactbits | Folder | Carpeta azul con hojas que se abren | B (evidencias) |
| reactbits | True Focus | Corchetes que enfocan palabra por palabra | B ("Registra · Revisa · Prepara · Reporta") |
| reactbits | Scroll Reveal, Gradual Blur, Ripple Grid, Aurora | Revelado de texto al hacer scroll, desenfoque en los bordes, retícula | A, C |
| modulify | **Margin** | Serif con *itálica*, ruta de 8 paradas, FAQ numerada en serif, CTA gigante con botón circular, footer con newsletter | A |
| modulify | **Serene** | Palabras en contorno superpuestas ("Distractions / Overwhelm"), puntos de progreso a la izquierda, chips de notificaciones flotando | A (el problema) |
| modulify | **Quayside** | Titular con subrayado azul, **tarjeta de ruta con nodos y cifras en vivo**, ticker mono, logos, bento con mini UI "RUNNING" | B |
| modulify | DocAgent, Vaultic | UI densa y creíble, pestañas que cambian la ventana, hero enmarcado | D, E |
| motionin | Folio | Lista grande de títulos a la izquierda e imagen a la derecha | A, C (grupos y publicaciones) |
| motionin | Alive, Pixels | Serif y bold mezcladas; ilustración sobre cuadrícula | A |
| motionin | Filament, Benchmark, Aurora | Hilos de luz, número gigante con lista, cinta | 2.0, C |
| landdding | /color/navy, /color/blue | Navy #081220; tendencia 2026 de azules cobalto | Todas |
| wonderlist | Home | Lista de palabras gigantes ("SaaS. Agency. Portfolio."), Figma con tarjetas flotantes | B |
| scrolltide | **Heliotrope** | Grabado en semitono, serif itálica, **anotaciones mono con líneas guía** ("1,204 arrays listening") | A (hero de datos editorial) |
| scrolltide | Hushfall, Aerie | Tarjetas de instrumentos flotando con datos; cielo claro | B |
| land-book | "university" | Retratos tipo Faculty AI, Oxbridge "Browse programs" | C |
| godly → recent | Websites, Interface | Barra lateral mínima con un punto, tarjeta de progreso | Paneles |
| supahero | Heroes | "Engineering the future of aging medicine": ciencia sobria | C |
| footer.design | Large Type, Grid, **Lantern** | Wordmark gigante; columnas; azul sólido | A, B, C |
| 60fps | Readiness meter, onboarding | Medidor semicircular con mini-stats | Paneles |
| cta.gallery | Hiartem, Native Security, Bannerbear | CTA con gradiente, CTA con formulario oscuro, línea punteada | B, C, A |
| grainient | Colecciones | "Hero Gradients" de azul a blanco, Dither | B |
| backgrounds.supply | "Peek into the vault" | Categorías como tarjetas con fondo propio | C (semilleros) |
| on.design | Darius Dan, Sorvex, Rank Fast | Tarjetas verticales numeradas 001–004 de color; sistema de marca de un solo color | A, B |
| iconly | Íconos de apps | Squircle con un glifo | Ícono de la app |
| threejsassets, polyfork | Research Lab, Graduate Student | Hay kits académicos, pero **sin 3D** por decisión del usuario | — |

## Cómo queda cada dirección

- **A · Editorial científico:** Margin, Heliotrope, Serene, Folio y Alive.
- **B · Producto luminoso:** Quayside, Magic Bento claro, True Focus, Folder, Hiartem y Lantern.
- **C · Portal de datos (LIDIS mejorado):** métricas e integrantes de LIDIS con Chroma Grid, Profile Card, Faculty AI y sección de noticias oscura.
