# Referencia de formularios de CvLAC

Campos que pide CvLAC en cada formulario, tomados de capturas de la plataforma
real hechas por el equipo el 2026-12-10. Es la fuente para el checklist y los
contratos: cuando una regla de Trayecta y esta página no coinciden, manda esta
página, hasta que CvLAC cambie.

**Las capturas originales no se versionan:** contienen datos personales reales.
Para la guía visual del asistente hay que tomar capturas nuevas con una cuenta de
prueba o anonimizarlas.

`*` = obligatorio en CvLAC. Lista = CvLAC ofrece opciones cerradas.

## Comunes a todos los productos

- Tras guardar, CvLAC abre secciones aparte para **coautores**, **palabras
  clave**, **áreas de conocimiento** y, en algunos tipos, **reconocimientos**.
  Ninguna se llena en el formulario principal.
- La vista de un artículo guardado muestra la revista como ISSN y nombre
  («2184061X Revista»): CvLAC identifica la revista por su ISSN.
- Revista, libro, editorial, ciudad e institución **se eligen de un buscador**
  de CvLAC, no se escriben libres. Trayecta guarda el texto para que la persona
  lo busque.

### Pasos después de guardar

Capturas del 2026-12-11. Cada sección es una lista **ordenada por importancia**,
con flechas para subir y bajar, Añadir, Quitar y Aceptar.

| Sección | Cómo funciona |
|---|---|
| Coautores | Nombres como «Apellidos, Nombres». El investigador aparece como el primero |
| Palabras clave | Se eligen de un vocabulario **del currículo** («Palabras clave registradas en su currículo»): se crean, editan o eliminan allí y se vinculan a cada producto |
| Áreas de conocimiento | Lista elegida de la clasificación de CvLAC |
| Reconocimientos | Lista de premios o menciones del producto |

Qué secciones ofrece cada tipo, según el texto de su formulario:

| Tipo | Coautores | Palabras clave | Áreas | Reconocimientos | Otras |
|---|---|---|---|---|---|
| Artículo | Sí | Sí | Sí | Sí | |
| Capítulo | Sí | Sí | Sí | No | Referencias en revistas y en libros |
| Libro | Sí | Sí | Sí | Sí | Referencias en revistas y en libros |
| Evento científico | Sí | Sí | Sí | Sí | Productos del evento |
| Informe de investigación | Sí | No | No | No | |

Las referencias en revistas y en libros no tienen captura todavía.

## Producción bibliográfica

### Artículo publicado en revista especializada

Ruta: Producción bibliográfica › Producción bibliográfica resultado de
investigación › Artículos de investigación.

| Campo | Regla |
|---|---|
| Tipo de artículo | Lista: completo (por defecto), corto, revisión, caso clínico |
| Título del artículo * | |
| Página inicial *, Página final * | Dos campos |
| Idioma | Lista, por defecto español |
| Año *, Mes | |
| Revista * | Buscador de CvLAC |
| Volumen * | |
| Fascículo | «N/A» si la revista no tiene fascículo |
| Serie | |
| Ciudad | Buscador |
| Medio de divulgación | Lista: papel, … |
| Sitio web (URL) | |
| DOI | Ejemplo de CvLAC: `10.1145/1067268` |

Los resúmenes presentados en eventos **no** van aquí: van en Evento científico.

### Capítulo en libro resultado de investigación

| Campo | Regla |
|---|---|
| Título del capítulo * | |
| Página inicial *, Página final | |
| Número de páginas * | |
| Año *, Mes * | |
| Libro * | Buscador de CvLAC |
| Serie, Edición | |
| Lugar de publicación | Lista |
| Medio de divulgación | Lista |
| Disciplina * | Se pueden añadir varias |

### Libro completo resultado de investigación

| Campo | Regla |
|---|---|
| Título del libro * | |
| Año *, Mes * | |
| ISBN * | Ejemplo de CvLAC: `978-958-15481-8-8` |
| Lugar de publicación | Lista |
| Medio de divulgación | Lista |
| Medio de publicación | Editorial nacional, libro indexado en BCI o Scopus, editorial internacional |
| Editorial * | Buscador de CvLAC |
| Disciplina * | Varias |
| Premios y menciones | |
| Soportes | Certificación de los créditos de la obra; certificación de la institución que avala |

## Apropiación social y circulación de conocimiento

### Evento científico

Ruta: Circulación de conocimiento especializado › Evento científico. Las
ponencias, los pósteres y los capítulos de memoria se registran **dentro del
evento**, no como productos sueltos.

| Campo | Regla |
|---|---|
| Nombre del evento * | |
| Tipo de evento | Lista |
| Ámbito | Lista: nacional, internacional |
| Ciudad o municipio * | Buscador |
| Fecha de inicio *, Fecha de fin | Fecha completa, no solo año y mes |
| Lugar del evento | |
| Rol * | Varios: organizador, ponente magistral, ponente, asistente, compilador de memorias, traductor simultáneo |
| Productos del evento | Presentación de trabajo, póster, capítulo de memoria |
| Tipo de participación de la institución | Lista, p. ej. patrocinadora |
| Institución * | Buscador |
| Resumen del evento | |

### Informe de investigación

| Campo | Regla |
|---|---|
| Título del informe * | |
| Año *, Mes | |
| Proyecto de investigación | Se elige entre los proyectos ya registrados en CvLAC |

## Datos generales

### Identificación

CvLAC pide datos de identidad y datos sensibles: documento, lugar de expedición,
fecha y lugar de nacimiento, estado civil, libreta militar, pasaporte, visa,
sexo, población víctima del conflicto, discapacidad y grupo étnico.

**Trayecta no los pide ni los guarda.** No hacen falta para preparar la
producción, y los cuatro últimos son datos sensibles según la Ley 1581 de 2012.
Lo único útil de esta pantalla es el **nombre en citaciones bibliográficas**.

### Áreas de conocimiento

Lista ordenada por relevancia, elegida de la clasificación de CvLAC.

### Línea de investigación

| Campo | Regla |
|---|---|
| Línea de investigación * | |
| Activa * | Sí o no |
| Objeto o dominio de la línea * | Texto |

Tras guardar: palabras clave, áreas de conocimiento y sectores de aplicación.

En Trayecta: publicaciones con `coautores`, `palabrasClave`, `areasConocimiento`
y `reconocimientos` ([contrato](contratos-publicaciones.md)); perfil con `nombreCitaciones`, `areasConocimiento` y `enlaces`, y
líneas en `features/lineas` ([contrato](contratos-perfil.md)).

### Redes sociales académicas e identificadores de autor

Una URL por cada una que se marque.

- Redes: Google Scholar, ResearchGate, SSRN, Academia.edu, Mendeley,
  LinkedIn, repositorios disciplinares, repositorios institucionales.
- Identificadores: ResearcherID (WoS), Autor ID (Scopus), ORCID, otro.

## Trayectoria (Entrega 2)

### Formación académica

| Campo | Regla |
|---|---|
| Formación, perfeccionamiento o posgrado * | Lista de niveles (no vista completa) |
| Institución * | Buscador |
| Municipio * | Buscador |
| Título obtenido * | |
| Intensidad horaria semanal * | Número |
| Fecha de inicio * | Mes y año |
| Fecha de graduación | Mes y año; vacía mientras está en curso |

Tras guardar: palabras clave, áreas de conocimiento y sectores de aplicación.

### Formación complementaria

Los mismos campos que la académica, más:

| Campo | Regla |
|---|---|
| Programa académico * | Buscador |
| Promedio acumulativo de los periodos cursados | |
| Si no ha concluido, tiempo que lleva la formación | Número y unidad de tiempo (lista) |

### Experiencia profesional

| Campo | Regla |
|---|---|
| Institución * | Buscador |
| Fecha de inicio * | Mes y año |
| Fecha de finalización | Mes y año |
| Dedicación * | Horas, y unidad: lista que empieza por «Semanales» |
| ¿Es su institución actual? | Sí o no |
| Información adicional | Texto |

Tras guardar: actividades de administración, de investigación y de docencia
(sin captura todavía).

### Proyectos

| Campo | Regla |
|---|---|
| Tipo de proyecto * | Investigación y desarrollo; investigación, desarrollo e innovación; extensión y responsabilidad social en CTeI; investigación + creación |
| Título del proyecto * | |
| Fecha de inicio * | Año y mes |
| Fecha de fin | Año y mes |
| Participación en el proyecto * | Lista; se vio «Investigador principal» |
| Código del proyecto (SIGP o entidad financiadora) | |
| El proyecto es * | Financiado o solidario |
| Fuente de financiación * | Interna o externa |

Institución principal del proyecto, en el mismo formulario:

| Campo | Regla |
|---|---|
| Tipo de participación * | Lista; se vio «Financiadora» |
| Nombre de la institución * | Buscador |
| Número o código del acto administrativo * | |
| Fecha del acto administrativo * | Fecha completa |
| Valor del proyecto sin contrapartida * | Pesos |
| Resumen | Hasta 4000 caracteres |

Tras guardar: integrantes, otras instituciones y productos del proyecto.

### Aportes y contribuciones

**Un solo texto** del currículo, de hasta 4000 caracteres: «los principales
aportes y contribuciones de su investigación en el ámbito nacional e
internacional». No es una lista de aportes clasificados.

### Idiomas

| Campo | Regla |
|---|---|
| Idioma * | Lista |
| Nivel de lectura, escritura, habla y escucha * | Cada uno: deficiente, aceptable o bueno |

## Pendiente de revisar

El paquete de capturas cubre unas 75 secciones más: el resto de producción
bibliográfica, producción técnica y tecnológica, investigación-creación,
apropiación social, actividades de formación y de evaluación, proyectos,
reconocimientos y el resto de datos generales (formación, experiencia,
idiomas, direcciones). Se documentan cuando su entrega llegue.
