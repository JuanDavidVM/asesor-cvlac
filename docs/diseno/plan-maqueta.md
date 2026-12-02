# Trayecta: plan de la maqueta de diseño

> Antes "Asesor CvLAC" · UNIAJC / Unicamacho · Fecha: 30-nov-2026
> Repo base: `JuanDavidVM/asesor-cvlac` (rama `feature/next-neon-base`)

---

## 1. Contexto

**Qué es Trayecta**
- Es una app para que los investigadores de la UNIAJC organicen su trayectoria y preparen lo que después cargan a mano en CvLAC (MinCiencias).
- Módulos: perfil, publicaciones, formación, proyectos, contribuciones, experiencia, evidencias y recordatorios.
- Incluye un **checklist por categoría CvLAC** con tres estados: pendiente → preparado → reportado.

**Stack**
- Next.js 16.4, React 19 y TypeScript. Planeados: Neon Postgres, Drizzle y Better Auth.
- **No hay UI.** Todo lo visual queda definido por esta maqueta.

**Por qué la directora quiere "algo como LIDIS"**
- LIDIS (USB Cali) muestra **datos vivos del GrupLAC**: indicadores, producción por tipología, gráfica anual y ficha por integrante.
- La UNIAJC **no tiene nada parecido**. Su sección de investigación es WordPress de alrededor de 2016 y cada uno de los 10 grupos avalados es una página de texto con enlaces "Ir al CvLAC".
- Fuente de datos posible: las páginas públicas de GrupLAC y CvLAC en scienti.minciencias.gov.co, leídas **en servidor y guardadas en caché** (LIDIS las lee desde el navegador del visitante, que es lento y frágil).

**Alcance propuesto** (pendiente de acordar con Juan David, porque el backlog deja fuera hoy la integración con CvLAC):
1. **Portal público** de Trayecta: grupos, integrantes y producción de la UNIAJC.
2. **Espacio privado** del investigador: el asesor.

---

## 2. Identidad: azul y blanco

Decisión del usuario: **predominio azul y blanco**. Del amarillo institucional, como mucho un punto mínimo; puede omitirse.

| Token | Hex | Uso |
|---|---|---|
| `white` | #FFFFFF | Fondo principal |
| `paper` | #F5F8FC | Fondo alterno de secciones y panel (blanco con un tinte azul) |
| `blue-50` | #EAF2FB | Superficies suaves, chips, hover |
| `blue-100` | #D3E3F6 | Bordes activos, estado *preparado* |
| `blue-300` | #7FA9DB | Gráficas secundarias |
| `blue-600` | **#004F9F** | **Azul UNIAJC**: primario, botones, enlaces, estado *reportado* |
| `blue-700` | #00427E | Hover del primario, footer, secciones oscuras |
| `blue-900` | #0A1F3D | Texto principal (tinta azul casi negra) |
| `slate` | #51627A | Texto secundario |
| `line` | #E3EAF3 | Bordes y divisores |
| `signal` (opcional) | #F5D42E | Solo un punto o subrayado; nunca como texto sobre blanco |

- **Estados sin verde, todo en tonos de azul.** Pendiente: contorno gris. Preparado: relleno blue-50 con borde blue-100. Reportado: azul sólido #004F9F con check blanco. Vencido: un rojo discreto, usado solo en recordatorios.
- **Tipografía.**
  - UI y titulares: **Geist** o **Inter Tight**.
  - Acento editorial: **Instrument Serif itálica**, para una palabra por titular. Es la mezcla que vi resuelta en backgrounds.supply, Margin y Hushfall. LIDIS intenta lo mismo con Bodoni, pero queda mejor así.
  - Datos y etiquetas: **Geist Mono** en versalitas pequeñas, como las etiquetas "10 COURSES" de Margin.
- **Motivo de marca: "la línea de trayecto".** Un camino con paradas numeradas que une los hitos del investigador. Salió de dos referencias reales:
  - Margin: la sección "The route" con 8 paradas unidas por una línea.
  - Bannerbear en cta.gallery: una línea punteada que conecta miniaturas.
  - Se usa en el hero, en el checklist (cada categoría es una parada) y en el onboarding.
- **Logo.**
  - Trayecta: wordmark en minúsculas con la "y" o la "t" prolongada en una línea con un punto final.
  - UNIAJC: endoso "por Unicamacho" con el monograma U/J. Solo existe en PNG blanco; hay que vectorizarlo.
- **Iconos.**
  - UI: Lucide, trazo de 1.5.
  - Ícono de la app: squircle azul #004F9F con la línea de trayecto en blanco (estilo iconly.design).

---

## 3. Fichas detalladas de las referencias (segunda pasada, revisadas en pantalla)

### LIDIS: lidis.usbcali.edu.co
- **Stack:** Vite, React, Tailwind, shadcn, Recharts y un CMS propio.
- **Orden de la página:** hero → stats → semilleros (coverflow) → objetivos (tabs) → métricas GrupLAC → integrantes → noticias (sección oscura) → contacto → footer.
- **Tomamos:** los datos vivos del GrupLAC, la ficha por integrante, la producción por tipología con buscador y la gráfica anual con clic.
- **Mejoramos:**
  - SSR para que sea indexable.
  - Stats calculadas desde el GrupLAC (las suyas se contradicen: "100+" contra 63 integrantes).
  - Cuadrícula en vez de carrusel automático.
  - Contacto en el menú.
  - Líneas de investigación y proyectos como entidades propias.

### UNIAJC: uniajc.edu.co/investigacion
- **Lo que hay:** WordPress con Roboto y menú lateral de 10 ítems.
- **GRINTIC como ejemplo:** reseña, enlaces a GrupLAC, brochure y repositorio, 12 miembros con "Ir al CvLAC" y biografías largas. Sin métricas.
- **Tomamos:** la estructura real de la información (grupos, líneas, semilleros, revistas Sapientía y Actitud, repositorio DSpace). Esto se usa para los datos ficticios coherentes de la maqueta.

### reactbits.dev (componentes animados; se instalan con `npx shadcn add @react-bits/<Nombre>-TS-TW`)
Revisé 19 previews y sus props.

| Componente | Lo que vi | Uso en Trayecta |
|---|---|---|
| **Grainient** | Gradiente con grano y cursor que lo "revuelve". 23 props: `colors[]`, tipo linear/radial, ángulo, bands, softness, flow, grain, **Light Mode**. | Hero en modo claro: blanco → blue-100 → #004F9F, con grano 0.05 |
| Soft Aurora | Franja de luz horizontal difusa | Separador luminoso bajo el hero |
| **Dot Grid** | Retícula de puntos que reacciona al cursor y forma ondas al hacer clic | Fondo del portal de datos (dirección C) |
| Threads | Hilos finos ondulados | Alternativa de "trayectorias" en el hero |
| Topography | Curvas de nivel 3D | Muy recargado; solo para una sección oscura |
| Light Rays | Haz de luz desde arriba | Sección oscura de noticias |
| Silk / Gradient Blinds | Tela o persianas con brillo | Demasiado decorativo; descartado |
| **Magic Bento** | Cuadrícula de tarjetas con mini-gráficas (12.4k, $48.2k), borde que brilla y lista de pasos con check | Inicio del panel: avance, próximos pasos, recordatorios |
| **Pill Nav** | Navegación en pastilla con logo circular | Menú del portal público |
| Card Nav | Barra que se despliega en tarjetas | Menú en móvil |
| **Stepper** | Pasos 1-2-3-4 con indicador deslizante y botón Continue | Onboarding y "marcar como reportado" |
| **Animated List** | Lista con selección deslizante y teclado | Listas de registros del panel |
| Glass Surface | Vidrio líquido sobre foto | Un solo elemento flotante (barra de acciones) |
| **Blur Text** / Split Text | Titular que entra palabra por palabra | Titular del hero |
| Shiny Text | Brillo que recorre el texto | Etiqueta "Datos en vivo del GrupLAC" |
| Rotating Text | Palabra que rota dentro de una pastilla de color | "Organiza tus [publicaciones / proyectos / evidencias]" |
| **Count Up** | Contador animado | Indicadores: grupos, investigadores, productos |
| **Comet Dial** | Anillo con porcentaje (62 %) | Avance del checklist CvLAC |
| Slosh Gauge | Medidor tipo líquido | Alternativa, más juguetona; descartado |
| **Status Mark** | Spinner que se convierte en check | Al marcar "reportado" |
| Spring Check | Casilla con rebote | Ítems del checklist |
| Logo Loop | Marquesina de logos | MinCiencias, Sapientía, Actitud, repositorio y grupos |

### modulify.ai/templates (137 plantillas en 34 categorías)
- **Margin** (Education) es la referencia más útil del estudio:
  - Titular serif con palabra en itálica: "Learn the thing. Make the *thing*."
  - Fila de stats con número grande y etiqueta mono: "10 COURSES · 75 SHORT LESSONS…".
  - Tarjetas de cursos con foto.
  - Sección **"The route"**: paradas numeradas 01–08 unidas por una línea, con una tarjeta de lección flotando sobre la parada activa. → **Es el patrón base del checklist de Trayecta.**
- **Vaultic, DocAgent, Nexagent** (SaaS y AI): heroes con capturas del producto en perspectiva. → Hero con captura del panel.
- Pendiente: Margin es oscuro y con acento rojo. **Lo pasamos a blanco y azul.**

### motionin.design (secciones premium con su prompt)
Revisé el catálogo completo: unas 45 secciones.
- **Aurora:** una cinta de seda azul → magenta curvándose **sobre fondo blanco**, con titular "Build interfaces *that move people.*" a la izquierda. → **Hero de la dirección B**, con la cinta solo en azules UNIAJC.
- **Filament:** hilos de luz radiales sobre gradiente, con KPIs en tabs arriba ("140+ / $2.3B / 38 cities"). → Sección de indicadores del portal.
- **Benchmark:** número gigante a la izquierda y una lista de logros que hace scroll a la derecha, con el ítem activo en negro. → "10 grupos · 4 categorías · N productos".
- **Hardback:** estante 3D de libros con titular serif ("The Reading Hour"). → Publicaciones destacadas o revistas Sapientía y Actitud (opcional, pesado).
- **Pixels:** valores sobre papel milimetrado. → Fondo cuadriculado sutil.
- **Isle y Pantheon:** vidrio líquido. → Como mucho un elemento.
- Descartados por fuera de tono: Cabinet, Overworld, Rooster Rush, Revolver.

### landdding.com
- En la categoría Education hay pocas piezas: Biotic, Corndel, London Film School.
- **/color/blue** dice que la tendencia 2026 son "azules ricos, menos corporativos: cobaltos, navys pizarra, gradientes cobalto → teal", con hex de referencia #3691ED.
- Referencias concretas:
  - **Maze**: "Research at the pace of change", fondo blanco, titular grande y collage de UI.
  - **Replay**: titular serif con UI en perspectiva, en blanco y azul.
- **Tomamos:** azul cobalto vivo como acento junto al #004F9F, y el titular grande sobre blanco con UI flotante.

### wonderlist.design
- Titular negro enorme con **una sola palabra en azul** ("Web Designs **in Figma**").
- Ventana de Figma fija con tarjetas flotando alrededor; CTA azul sólido y otro con contorno.
- Tira de logos "Trusted by".
- **Tomamos:** el titular con una palabra en azul y la vitrina del producto con tarjetas flotantes (registro, checklist, recordatorio).

### iconly.design
- Galería de íconos de apps en squircle, planos con sombra suave (Phantom, Comet, Todoist, Public).
- El filtro por color azul no devolvió resultados.
- **Tomamos:** el ícono de Trayecta como squircle azul con un glifo blanco simple.

### scrolltide.co (168 plantillas, 172 shaders, 28 secciones)
- **Aerie** (3D Website): cielo con nubes, sol difuso y una cometa, **en blanco y celeste**, muy aireado. → Mood de la dirección B "Cielo".
- **Hushfall** y **Heliotrope**: titular serif con palabra itálica ("Reading the rain *as it falls*").
- Shaders: Total Eclipse, Mercury, Borealis, Iris Orb, etc. Son oscuros y para Trayecta solo sirven en una sección.
- Secciones: 28 footers y CTAs narrativos.
- **Tomamos:** el aire y la luz de Aerie para el hero claro, y el scroll suave con Lenis.

### land-book.com (con CAPTCHA en headless; revisado en el navegador)
- Pestañas Websites, Sections, Mobile, Motion y OG Images. La búsqueda "university" devuelve:
  - **Oxbridge University**: hero con foto y "Browse programs by" en una cuadrícula de íconos.
  - **Faculty AI**: wordmark gigante "FACULTY" y una cuadrícula de retratos titulada "Perspectives from the frontline".
  - Free University.
- **Tomamos:** la cuadrícula de retratos para integrantes (con foto o iniciales) y la cuadrícula "explorar grupos por área".

### godly.website → recent.design
- El dominio redirige. Feed en masonry con barra lateral ultramínima: texto gris pequeño, "Design •" activo con un punto, y categorías en pastillas.
- En Interface vi:
  - Una tarjeta de progreso: "Normal position health 52 %" con barra azul.
  - Un chip "To do".
  - Un panel de knowledge base.
  - Estados de IA.
- **Tomamos:** **la barra lateral del panel** al estilo recent (texto, punto para el activo, sin íconos pesados) y la tarjeta de progreso con barra azul.

### supahero.io (más de 500 heroes)
- Lo más relevante:
  - "The editor for what's next": UI de editor sobre fondo claro.
  - "Engineering the future of aging medicine": ciencia sobria, formas 3D suaves, titular blanco a la izquierda.
  - "New Era of Rank Tracking": dashboard en perspectiva.
- **Tomamos:** el hero con titular a la izquierda y el producto o una forma suave a la derecha. Ciencia con tono sobrio, no futurista.

### footer.design
- **Lantern:** fondo **azul sólido** con columnas de enlaces arriba y un **wordmark blanco gigante** con ícono abajo. → **Footer de Trayecta: "trayecta" a todo el ancho, blanco sobre #004F9F.**
- Baseten: mismo patrón sobre negro, con columnas Product / Resources / Legal.
- Linear Festivals: wordmark gigante en color sobre papel.

### 60fps.design (2.150 microinteracciones iOS)
- **Runmo Readiness Meter:** medidor semicircular con marcas, valor grande al centro y 3 mini-stats debajo. → Medidor "preparación para CvLAC" en el inicio del panel.
- Runmo Days Counter y Fresh Start Loader. → Contador de racha (opcional) y loader de arranque, útil para el arranque en frío de Neon.
- Revolut "Card Ready". → Animación al completar una categoría.

### cta.gallery
- Filtros por industria y modo.
- **Bannerbear:** panel azul claro, "Start a Free Trial" y una **línea punteada que conecta miniaturas**. → CTA final: "Empieza tu trayecto", con la línea de marca.
- Safds: modal de newsletter con foto. Lxlcreative: titular gigante con palabra en script.
- **Tomamos:** un CTA en bloque azul claro con la línea de trayecto. Nada de modales emergentes.

### grainient.supply
- Hero negro con aurora de grano y botón lima.
- Colecciones de 387 grainy, 511 smooth, 90 animados y 556 AI. Destacan **Dither Gradient I** (diagonal oscura → luz con tramado) y **SwiftGlow** (12 gradientes para modo claro).
- Shader Tool en tiempo real.
- **Tomamos:** SwiftGlow y el shader para exportar un gradiente claro en azules UNIAJC como imagen OG y póster del hero, con Grainient de reactbits como versión animada.

### backgrounds.supply
- Aurora magenta con nav en pastilla de vidrio, titular sans con **"*backgrounds*" en serif itálica**, CTA "Get Now" blanco y "Explore" oscuro.
- Mosaico de fondos con texto gigante encima y CTA flotante fijo abajo ("Get it for $49").
- Gradient Lab gratis.
- **Tomamos:** la combinación sans y serif itálica, y la nav en pastilla de vidrio.

### on.design
- Comunidad en masonry con filtros Popular, Recent, UI, Branding, UX y Minimal.
- **Rank Fast:** sistema de marca azul y blanco (brand book, papelería, UI). → **Referencia de cómo se ve una identidad solo azul y blanco.**
- Dashboards oscuros con barras azules y "One square. One cut. A new identity" (marca minimal).
- **Tomamos:** la disciplina de Rank Fast: un azul, un blanco, tipografía y nada más.

### threejsassets.com y polyfork.dev
- **threejs:** 3.186 GLB con Draco. Al buscar "book" salen Book Pyramid, Book Stack y Bookshelf, de estilo semi-realista.
- **polyfork:** 3.700 low-poly gratis. Al buscar "book" salen libros de corte fantasía.
- **Conclusión:** su estilo **no encaja** con lo premium y minimalista. Como mucho, un solo objeto (pila de libros) con material monocromo azul en el hero de la dirección A. **Por defecto, sin 3D.**

---

## 4. Tres direcciones visuales (todas en azul y blanco, con la línea de trayecto)

**A. Cuaderno (editorial)**
- Blanco con papel #F5F8FC. Titulares grandes en Geist con una palabra en Instrument Serif itálica azul.
- Stats con etiquetas mono, a la manera de Margin. Checklist como "ruta" de paradas.
- Footer azul al estilo Lantern.
- reactbits: Blur Text, Count Up, Animated List, Stepper, Spring Check.

**B. Cielo (luminoso)**
- Hero blanco con cinta o aurora en azules (motionin Aurora y Grainient modo claro), con el aire de Aerie.
- Nav en pastilla de vidrio y vitrina del producto con tarjetas flotantes (Wonderlist). Magic Bento en el panel.
- reactbits: Grainient (claro), Soft Aurora, Pill Nav, Magic Bento, Shiny Text, Rotating Text, Logo Loop.

**C. Datos (portal tipo LIDIS, mejor resuelto)**
- Dot Grid tenue de fondo. Indicadores al estilo Filament y Benchmark.
- Gráficas azules por tipología y año, cuadrícula de grupos y de retratos (Faculty AI).
- Medidor Comet Dial en el panel.
- reactbits: Dot Grid, Count Up, Comet Dial, Status Mark, Animated List.

**Recomendación:** B para la portada y el portal, C para las secciones de datos y A para el panel privado. Comparten tokens y motivo, así que conviven.

---

## 5. Tareas de la maqueta

**Fase 0: base**
1. Hoja de tokens azul y blanco (claro y oscuro), tipografía, espaciado, radios, sombras y motion.
2. Wordmark "trayecta" con la línea de trayecto, ícono squircle y endoso UNIAJC.

**Fase 1: propuestas (para elegir con la directora)**

3. Maqueta HTML navegable **A · Cuaderno**: portada y panel.
4. Maqueta HTML navegable **B · Cielo**: portada y panel.
5. Maqueta HTML navegable **C · Datos**: portada y panel.
6. Comparativo de una página.

**Fase 2: set completo en la dirección elegida**

*Público*
7. Portada: hero, indicadores, grupos en cuadrícula, cómo funciona, revistas y repositorio, noticias, CTA y footer Lantern.
8. Ficha de grupo: categoría, líneas, integrantes, producción por tipología, gráfica anual y GrupLAC.
9. Ficha de integrante: datos públicos y CvLAC.

*Acceso*
10. Registro, inicio de sesión y recuperación, con sus errores.

*Panel*
11. Shell: barra lateral al estilo recent.design y modo oscuro.
12. Inicio: medidor de preparación, ruta del checklist, recordatorios y estado vacío.
13. Perfil.
14. Patrón lista, detalle y formulario para publicaciones, formación, proyectos, contribuciones y experiencia.
15. Detalle de registro: faltantes, evidencias y "Marcar como reportado" con Stepper, Status Mark y confirmación.
16. Evidencias: arrastrar y soltar, progreso y error.
17. Recordatorios: pendientes, vencidos y atendidos.
18. Guía CvLAC paso a paso.

*Estados transversales*

19. Carga (incluido el arranque en frío de Neon), vacío, error, 404, sesión expirada, toasts, móvil a 375 px y foco de teclado.

**Fase 3: entrega a desarrollo**

20. Mapeo de componentes a shadcn y reactbits, tokens en CSS variables y Tailwind v4, y notas de accesibilidad (contraste AA de blue-600 sobre blanco: ≈8:1, aprueba).

## 6. Formato y verificación
- Cada propuesta como página HTML publicada (Artifact privado), con modo claro y oscuro, versión móvil y datos ficticios coherentes con los grupos reales de la UNIAJC.
- Verificar: contraste AA, sin scroll horizontal en móvil, `prefers-reduced-motion` y que existan todas las pantallas de §5.
