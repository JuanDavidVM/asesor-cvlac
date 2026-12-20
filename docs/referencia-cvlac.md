# Referencia de formularios de CvLAC

Campos que pide CvLAC en cada formulario, tomados de capturas de la plataforma
real hechas por el equipo el 2026-12-10. Las secciones de la Entrega 5 (desde
«Producción bibliográfica: demás tipos») se documentaron el 2026-12-18 con las
mismas capturas, copiando solo la estructura de cada formulario. Es la fuente para el checklist y los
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

## Evento científico e informe de investigación

### Evento científico

Ruta: Circulación de conocimiento especializado › Eventos científicos › Crear evento científico.
Las presentaciones de trabajo, los pósteres y los capítulos de memoria se registran **dentro del evento**: en el formulario se marcan con casillas y, según el texto de CvLAC, «al guardar esta información se desplegarán las opciones para registrar los productos resultado del evento», además de coautores, palabras clave, áreas de conocimiento y reconocimientos. El listado (Evento, Fecha de inicio, Detalles, Editar, Eliminar) lleva una NOTA: aquí también se registran talleres de formación para desarrollo de competencias específicas en detección temprana, diagnóstico, tratamiento y vigilancia epidemiológica del cáncer.

| Campo | Regla |
|---|---|
| Nombre del evento * | |
| Tipo de evento | Lista: Congreso, Seminario, Simposio, Encuentro, Taller, Otro (por defecto). Opciones según `cvlac_bot` |
| Ámbito | Lista: nacional, internacional |
| Ciudad/Municipio * | Buscador de CvLAC («Seleccionar») |
| Fecha inicio * | Fecha completa (selector de calendario) |
| Fecha fin | Fecha completa (selector de calendario) |
| Lugar del evento | |
| Rol * | Varios (casillas): Organizador, Ponente magistral, Ponente, Asistente, Compilador de memorias, Traductor simultáneo |
| Seleccione los productos realizados en este evento | Varios (casillas): Registrar presentación de trabajo, Registrar póster, Registrar capítulo de memoria |
| Tipo de participación de la institución | Lista: gestionadora (la organiza), patrocinadora (por defecto). Según `cvlac_bot` |
| Institución * | Buscador de CvLAC («Seleccionar») |
| Resumen del evento | Texto largo (sin límite visible) |

Productos asociados al evento: según `cvlac_bot` ([bot-cvlac.md](bot-cvlac.md)), la presentación de trabajo y el póster se llenan en el mismo formulario al marcar su casilla. La presentación pide tipo (Ponencia, Conferencia, Comunicación, Otro), título, fecha, idioma y país; el póster pide título, lugar, fecha, idioma y país. Los coautores se vinculan al evento ya guardado como integrantes, cada uno con su rol. Las capturas solo muestran las tres casillas del formulario principal. **No hay captura** de los subformularios de presentación de trabajo, póster o capítulo de memoria que aparecen tras guardar, ni de la sección de instituciones participantes más allá del par «Tipo de participación + Institución» (no se ve botón para añadir varias). Ver Dudas.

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

## Producción bibliográfica: demás tipos

Notas de lectura:

- En todas las listas desplegables las capturas muestran el control **cerrado**:
  solo se ve el valor por defecto («Seleccione» u otro). Se indica como «Lista
  (por defecto: X; opciones no visibles)».
- «Buscador de CvLAC» = caja de texto con enlace al lado («Buscar»,
  «Seleccionar» o «Búsqueda y Selección»).
- Los ejemplos de formato (ISBN, ISSN, DOI) son textos de ayuda del propio
  CvLAC, no datos de la cuenta.

### Boletín divulgativo

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Boletín.
Listado «Boletines divulgativos» (columnas: Nombre del boletín, Detalles, Editar,
Eliminar) con enlace «Crear». Al guardar se despliega solo la opción de registrar
**coautores**. No pide soportes.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Ámbito | Lista (por defecto: Nacional; opciones no visibles) |
| Fecha de publicación * | Fecha completa (caja con calendario) |
| Medio de circulación | Lista (por defecto: Periódico; opciones no visibles) |
| Institución que lo publica * | Buscador de CvLAC («Seleccionar») |
| Lugar de publicación | Texto libre |
| Sitio web (URL) | |

### Libro de creación (Piloto)

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Libro de creación.
Listado con columnas Título del libro de creación, Año, Detalles, Editar,
Eliminar. Al guardar se despliegan **áreas de conocimiento, coautores y palabras
clave**. Adjunta dos soportes: «Certificación de evaluación de pares o de
evaluación de un comité editorial» y «Certificación emitida por el representante
legal» (botón «Elegir archivo» y enlace «Borrar» en cada uno).

| Campo | Regla |
|---|---|
| Título del libro * | |
| Año *, Mes * | Año y mes (dos listas, por defecto «Seleccione») |
| ISSN | Ayuda de formato: «Ej: 1234-5678» |
| ISBN | Ayuda de formato: «Ej: 978-958-15481-8-8» (no obligatorio aquí) |
| Medio de divulgación | Lista (por defecto: Seleccione; opciones no visibles) |
| Lugar de publicación | Lista (por defecto: Seleccione; opciones no visibles) |
| ¿Cuál fue el medio de publicación del libro? | Opción única: Editorial nacional (por defecto), Editorial internacional |
| Editorial * | Buscador de CvLAC («Buscar») |
| Disciplina * | Caja de texto con botón «Añadir» (admite varias, ver Dudas) |
| Certificación de evaluación de pares o de evaluación de un comité editorial | Archivo adjunto |
| Certificación emitida por el representante legal | Archivo adjunto |

### Libros de divulgación y/o Compilación de divulgación

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Libros de divulgación y/o compilación de divulgación.
Listado con columnas Título del libro de divulgación y/o Compilación de
divulgación, Año, Detalles, Editar, Eliminar. Al guardar se despliegan
**coautores, referencias en revistas, referencias en libros, palabras clave y
áreas de conocimiento**. Adjunta un soporte: «Certificación emitida por el
representante legal» (con icono de información «i»).

| Campo | Regla |
|---|---|
| Título del libro * | |
| Año *, Mes * | Año y mes (dos listas) |
| ISBN * | Ayuda de formato: «Ej: 978-958-15481-8-8» |
| Lugar de publicación | Lista (por defecto: Seleccione; opciones no visibles) |
| Medio de divulgación | Lista (por defecto: Seleccione; opciones no visibles) |
| ¿Cuál fue el medio de publicación del libro de divulgación y/o Compilación de divulgación? | Opción única: Editorial nacional (por defecto), Editorial internacional |
| Editorial * | Buscador de CvLAC («Buscar») |
| Disciplina * | Caja de texto con botón «Añadir» |
| Certificación emitida por el representante legal | Archivo adjunto |

### Libros de formación

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Libros de formación.
Listado «Libro de Formación» (columnas: Título del libro de formación, Año,
Detalles, Editar, Eliminar). Al guardar se despliegan **coautores, referencias en
revistas, referencias en libros, palabras clave y áreas de conocimiento**.
Adjunta un soporte: «Certificación emitida por el representante legal». Es el
único libro de esta familia con **Tipo de libro**.

| Campo | Regla |
|---|---|
| Título del libro * | |
| Año *, Mes * | Año y mes (dos listas) |
| ISBN * | Ayuda de formato: «Ej: 978-958-15481-8-8» |
| Lugar de publicación | Lista (por defecto: Seleccione; opciones no visibles) |
| Medio de divulgación | Lista (por defecto: Seleccione; opciones no visibles) |
| Tipo de libro * | Lista (por defecto: Seleccione; opciones no visibles) |
| ¿Cuál fue el medio de publicación del libro de formación? | Opción única: Editorial nacional (por defecto), Editorial internacional |
| Editorial * | Buscador de CvLAC («Buscar») |
| Disciplina * | Caja de texto con botón «Añadir» |
| Certificación emitida por el representante legal | Archivo adjunto |

### Manuales y Guías Especializadas

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Manuales y guías especializadas.
Listado con columnas Título del manual y guía especializada, Año, Detalles,
Editar, Eliminar. Al guardar se despliegan **coautores, referencias en revistas,
referencias en libros, palabras clave y áreas de conocimiento**. Adjunta un
soporte: «Certificación emitida por el representante legal». Es el único de esta
familia que exige un **proyecto de investigación** asociado.

| Campo | Regla |
|---|---|
| Título del manual o guía * | |
| Año *, Mes * | Año y mes (dos listas) |
| ISBN * | Ayuda de formato: «Ej: 978-958-15481-8-8» |
| Lugar de publicación | Lista (por defecto: Seleccione; opciones no visibles) |
| Medio de divulgación | Lista (por defecto: Seleccione; opciones no visibles) |
| ¿Cuál fue el medio de publicación del libro de manuales y guías especializadas? | Opción única: Editorial nacional (por defecto), Editorial internacional |
| Editorial * | Buscador de CvLAC («Buscar») |
| Disciplina * | Caja de texto con botón «Añadir» |
| Proyecto de investigación * | Lista (por defecto: [Seleccione]); casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Certificación emitida por el representante legal | Archivo adjunto |

### Otra publicación divulgativa

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Otra publicación divulgativa.
Listado con columnas Nombre del documento, Año, Detalles, Editar, Eliminar, enlace
«Crear publicación divulgativa» y «Ayuda relacionada». Al guardar se despliegan
**coautores, palabras clave, áreas de conocimiento y reconocimientos**. No pide
soportes.

| Campo | Regla |
|---|---|
| Tipo/Clase | Opción única: Epílogo (por defecto), Introducción, Prólogo, Otra |
| Título de la publicación a la que pertenece * | |
| Autor de la publicación | Texto libre |
| Año *, Mes | Año y mes (dos listas; el año viene preseleccionado con el año en curso y el mes con «Enero») |

### Otro artículo publicado

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Otro artículo publicado.
Listado con columnas Artículo, Año, Detalles, Editar, Eliminar, enlace «Crear otro
artículo publicado» y «Ayuda relacionada». Al guardar se despliegan **coautores,
palabras clave, áreas de conocimiento y reconocimientos**. No pide soportes.

| Campo | Regla |
|---|---|
| Tipo/Clase * | Opción única: Periódico de noticias (por defecto), Revista de divulgación, Cartas al editor, Reseñas de libros, Columnas de opinión |
| Título del artículo * | |
| Página Inicial *, Página Final * | Dos campos |
| Idioma | Lista (por defecto: Español; opciones no visibles) |
| Año *, Mes | Año y mes (dos listas; mes por defecto «Enero») |
| Revista * | Buscador de CvLAC («Buscar») |
| Volumen * | |
| Fascículo Revista | |
| Serie Revista | |
| Ciudad | Buscador de CvLAC («Búsqueda y Selección») |
| Medio de divulgación | Lista (por defecto: Papel; opciones no visibles) |
| Sitio web (URL) | |
| DOI (Digital Object Identifier) | Ayuda de formato: «Ejemplo. 10.1145/1067268» |

### Otro capítulo publicado

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Otro capítulo publicado.
Listado «Otros capítulos publicados» (columnas: Título del capítulo, Año, Título
del libro, Detalles, Editar, Eliminar), enlace «Crear capítulo de libro publicado»
y «Ayuda relacionada». Al guardar se despliegan **coautores, palabras clave, áreas
de conocimiento y reconocimientos**. No pide soportes.

| Campo | Regla |
|---|---|
| Título del capítulo * | |
| Página Inicial * | |
| Página Final | No obligatoria aquí |
| Número Páginas * | Número |
| Año *, Mes * | Año y mes (dos listas) |
| Libro * | Buscador de CvLAC («Buscar») |
| Serie | |
| Edición | |
| Lugar de publicación | Lista (por defecto: Colombia; parece lista de países, opciones no visibles) |
| Medio de divulgación | Lista (por defecto: Seleccione; opciones no visibles) |

### Otro libro publicado

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Otro libro publicado.
**No tiene formulario de creación.** El listado (columnas: Nombre del libro
publicado, Año, Detalles; sin Editar ni Eliminar) avisa que el módulo ya no
permite crear productos porque se habilitaron módulos nuevos: traducciones
filológicas y edición de fuentes, libros de creación (Piloto), libros de
formación, libros de divulgación o compilación de divulgación, y manuales y guías
especializadas. Pide cambiar la tipología de lo ya registrado con el enlace
«Verificador de tipología» para que cuente en el modelo de medición.

| Campo | Regla |
|---|---|
| (sin campos) | Solo consulta; los registros antiguos se reclasifican con el «Verificador de tipología» |

### Traducción

Ruta: Producción bibliográfica › Demás tipos de producción bibliográfica › Traducción.
Listado «Traducciones» (columnas: Nombre de la traducción, Año, Detalles, Editar,
Eliminar), enlace «Crear Traducción» y «Ayuda relacionada». Al guardar se
despliegan **coautores, palabras clave y áreas de conocimiento**. No pide
soportes.

| Campo | Regla |
|---|---|
| Tipo/Clase * | Opción única: Artículo, Libro, Otra (por defecto) |
| Nombre del documento original * | |
| Autor del documento original | Texto libre |
| Idioma de la traducción | Lista (por defecto: Español; opciones no visibles) |
| Idioma del documento original | Lista (por defecto: Español; opciones no visibles) |
| Año *, Mes | Año y mes (dos listas; mes por defecto «Enero») |
| Medio de divulgación | Lista (por defecto: Papel; opciones no visibles) |
| Edición | |
| Serie | |

### Nota científica

Ruta: Producción bibliográfica › Nota científica.
Listado «Notas científicas» (columnas: Título de la nota científica, Año,
**Categoría**, Detalles, Editar, Eliminar), enlace «Crear nota científica» y
«Ayuda relacionada». El texto del formulario no menciona secciones posteriores a
guardar. Aviso «Importante»: si la revista no tiene fascículo, escribir N/A (No
Aplica). No pide soportes.

| Campo | Regla |
|---|---|
| Título de la nota * | |
| Medio de divulgación | Lista (por defecto: Papel; opciones no visibles) |
| Página Inicial *, Página Final * | Dos campos |
| Idioma | Lista (por defecto: Español; opciones no visibles) |
| Año *, Mes | Año y mes (dos listas; mes por defecto «Enero») |
| Sitio web (URL) | |
| DOI (Digital Object Identifier) | Ayuda de formato: «Ejemplo. 10.1145/1067268» |
| Revista * | Buscador de CvLAC («Buscar») |
| Volumen * | |
| Fascículo Revista | «N/A» si la revista no tiene fascículo |

### Traducciones Filológicas y Edición de Fuentes

Ruta: Producción bibliográfica › Producción bibliográfica resultado de investigación › Traducciones filológicas y edición de fuentes.
Listado con columnas Título de la tradución filológica y edición de fuentes, Año,
Detalles, Editar, Eliminar. Al guardar se despliegan **coautores, referencias en
revistas, referencias en libros, palabras clave y áreas de conocimiento**.
Adjunta dos soportes: «Certificación de los créditos de la obra» y
«Certificación de la institución que avala». A diferencia de los otros libros,
la pregunta del medio de publicación incluye la opción de libro indexado en BCI o
Scopus.

| Campo | Regla |
|---|---|
| Título del libro * | |
| Año *, Mes * | Año y mes (dos listas) |
| ISBN * | Ayuda de formato: «Ej: 978-958-15481-8-8» |
| Lugar de publicación | Lista (por defecto: Seleccione; opciones no visibles) |
| Medio de divulgación | Lista (por defecto: Seleccione; opciones no visibles) |
| ¿Cuál fue el medio de publicación del libro de traducciones filológicas y edición de fuentes? | Opción única: Editorial nacional (por defecto), Libro indexado en el Book Citation Index (BCI) / Libro Indexado en Scopus, Editorial internacional |
| Editorial * | Buscador de CvLAC («Buscar») |
| Disciplina * | Caja de texto con botón «Añadir» |
| Certificación de los créditos de la obra | Archivo adjunto |
| Certificación de la institución que avala | Archivo adjunto |

## Circulación de conocimiento especializado

### Consultoría científico-tecnológica

Ruta: Circulación de conocimiento especializado › Consultoría científico-tecnológica › Crear consultoría.
Tras guardar, CvLAC abre secciones para **secretos empresariales**, coautores, palabras clave, áreas de conocimiento y reconocimientos. El listado muestra Consultoría, Detalles, Editar, Eliminar.

| Campo | Regla |
|---|---|
| Tipo/Clase | Lista (botones de opción): Servicios de proyectos de IDI (por defecto), Acciones de transferencia tecnológica, Comercialización de tecnología, Desarrollo de productos, Análisis de competitividad, Implementación de sistemas de análisis, Consultoría en artes, arquitectura y diseño, Otro |
| Nombre de la consultoría * | |
| Idioma | Lista, por defecto español |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Fecha de inicio * (Mes, Año) | Año y mes: Mes es lista (por defecto Enero), Año es lista («Seleccione») |
| Fecha de fin (Mes, Año) | Año y mes |
| Disponibilidad | Lista, por defecto «Restringido» (otras opciones no visibles) |
| Duración (meses) | Número |
| Número del contrato de la consultoría | |
| Institución en la cual prestó el servicio | Buscador de CvLAC («Buscar») |
| El producto tiene | Lista (botones de opción): Ninguno (por defecto), Registro, Patente, Secreto Empresarial |

### Documento de trabajo

Ruta: Circulación de conocimiento especializado › Documentos de trabajo › Crear documento de trabajo.
El listado aclara que aquí también se registran documentos tipo **Policy brief** (además de working papers). Tras guardar: coautores, palabras clave, áreas de conocimiento y reconocimientos. Listado: Nombre del documento, Año, Detalles, Editar, Eliminar.

| Campo | Regla |
|---|---|
| Nombre del documento * | |
| Número Páginas | Número |
| Año * | Lista (por defecto el año en curso) |
| Mes | Lista, por defecto Enero |
| Instituciones participantes | Texto largo (área de texto libre, sin buscador) |
| Sitio web | |
| DOI (Digital Object Identifier) | Ejemplo de CvLAC: `10.1145/1067268` |

### Edición

Ruta: Circulación de conocimiento especializado › Ediciones › Crear Edición.
Tras guardar: coautores, palabras clave, áreas de conocimiento y reconocimientos. Listado: Edición, Año, Detalles, Editar, Eliminar.

| Campo | Regla |
|---|---|
| Tipo de producto | Lista (botones de opción): Libro (por defecto), Anales, Catálogo, Compilación, Enciclopedia, Revista, Otro |
| Título de la edición * | |
| Fecha de publicación: Año * | Lista («Seleccione») |
| Fecha de publicación: Mes | Lista, por defecto Enero |
| Fecha de edición * | Fecha completa (selector de calendario) |
| Idioma | Lista, por defecto español |
| Libro * | Buscador de CvLAC («Buscar»). Con «Libro» marcado en Tipo de producto; la etiqueta puede cambiar con el tipo |
| Página web * | |
| Editorial * | Buscador de CvLAC («Buscar») |
| Número de Páginas | Número |
| Ciudad | Buscador de CvLAC («Seleccionar») |

### Informe técnico

Ruta: Circulación de conocimiento especializado › Informes › Informe técnico › Crear informe técnico.
Tras guardar: coautores, palabras clave, áreas de conocimiento y reconocimientos. El enlace «Regresar» habla del «listado de las consultorías e informes técnicos». Listado: Informe técnico, Categoría, Detalles, Editar, Eliminar.

| Campo | Regla |
|---|---|
| Nombre del informe * | |
| Idioma | Lista, por defecto español |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Fecha de presentación * (Mes, Año) | Año y mes: Mes es lista (por defecto Enero), Año es lista («Seleccione») |
| Disponibilidad | Lista, por defecto «Restringido» (otras opciones no visibles) |
| Número de páginas | Número |
| Número del contrato del informe | |
| Institución en la cual prestó el servicio | Buscador de CvLAC («Buscar») |
| Proyecto de investigación * | Lista de proyectos registrados («[Seleccione]»); casilla «Si el proyecto no se encuentra en el listado, haga click» |

### Nueva secuencia genética

Ruta: Circulación de conocimiento especializado › Nueva secuencia genética › Crear nueva secuencia genética.
El texto del formulario no anuncia secciones posteriores a guardar. Listado «Secuencias genéticas»: Nombre del Producto, Año, Detalles, Editar, Eliminar.

| Campo | Regla |
|---|---|
| Nombre de la secuencia genética * | |
| Fecha de Obtención * (Mes, Año) | Año y mes: Mes es lista (por defecto Enero), Año es lista («Seleccione») |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Base de datos donde está incluido el registro: Nombre * | |
| Base de datos donde está incluido el registro: Sitio web (URL) * | |
| Institución certificadora * | Buscador de CvLAC («Buscar») |

### Red de conocimiento especializado

Ruta: Circulación de conocimiento especializado › Redes de conocimiento especializado › Crear red de conocimiento especializado.
Tras guardar se abren secciones para registrar **los participantes y las comunidades** (no coautores ni palabras clave). Listado: Nombre de la red, Detalles, Editar, Eliminar.

| Campo | Regla |
|---|---|
| Nombre de la red * | |
| Lugar * | Buscador de CvLAC («Seleccionar») |
| Ubicación de la red | Lista, por defecto «Real» (otras opciones no visibles) |
| Sitio web | |
| Activo | Sí/No (lista, por defecto Sí) |
| Fecha inicio * | Fecha completa (selector de calendario) |

## Divulgación pública de la ciencia

Los cinco formularios de esta sección comparten estructura: una cabecera de datos, una línea divisoria y luego varios textos largos obligatorios de 4000 caracteres (con contador «0 de 4000» y botón de ayuda «i»), y al final un listado de documentos a adjuntar con enlaces «Adjuntar» y «Borrar». Los listados usan otra tabla (Mostrar N registros, Buscar, Nombre del producto, Año, Detalles, Editar, Eliminar) y el enlace se llama solo «Crear». Ningún texto de estos formularios anuncia secciones posteriores a guardar.

### Desarrollos web

Ruta: Divulgación pública de la ciencia › Desarrollos web › Crear.
Cubre páginas web-blogs, micrositios, aplicativos móviles y estrategia de redes sociales. Es el único de la sección que pide **Componente digital**, **¿Cómo se integra el usuario…?** y **Wireframe**, y dos soportes.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Fecha de presentación: Año * | Lista («Seleccione») |
| Fecha de presentación: Mes * | Lista («Seleccione») |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Medio de verificación * | Texto (con ayuda «i») |
| Público objetivo * | Lista desplegable tipo botón, posiblemente selección múltiple (opciones no visibles) |
| Género literario * | Lista (opciones no visibles) |
| Tipo * | Lista (opciones no visibles) |
| Componente digital * | Lista (opciones no visibles) |
| Ruta de circulación propuesta (Evidencia de alianzas para la difusión del contenido) * | Lista (opciones no visibles) |
| Enfoque diferencial | Sí/No (casilla «Si el producto cuenta con enfoque diferencial, haga clic aquí») |
| Proyecto de investigación * | Lista de proyectos registrados; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Descripción del público objetivo * | Texto largo (máx. 4000) |
| Conceptualización del formato * | Texto largo (máx. 4000) |
| Descripción del género en el que se enmarca * | Texto largo (máx. 4000) |
| ¿Cómo se integra el usuario dentro de la experiencia? * | Texto largo (máx. 4000) |
| Wireframe o esquema de página o plano de pantalla * | Texto largo (máx. 4000) |
| Lineamientos conceptuales * | Texto largo (máx. 4000) |
| Referentes creativos * | Texto largo (máx. 4000) |
| Características técnicas * | Texto largo (máx. 4000) |
| Estructura narrativa * | Texto largo (máx. 4000) |
| Soporte: Certificación de alianza estratégica para la producción y/o circulación del contenido * | Archivo adjunto (Adjuntar / Borrar) |
| Soporte: Wireframe o esquema de página o plano de pantalla * | Archivo adjunto (Adjuntar / Borrar) |

### Producciones de contenido digital audiovisual

Ruta: Divulgación pública de la ciencia › Producciones de contenido digital › Audiovisual › Crear.
Cubre cápsulas de video y video.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Fecha de presentación: Año * | Lista («Seleccione») |
| Fecha de presentación: Mes * | Lista («Seleccione») |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Medio de verificación * | Texto (con ayuda «i») |
| Duración * | Lista (opciones no visibles) |
| Público objetivo * | Lista desplegable tipo botón, posiblemente selección múltiple (opciones no visibles) |
| Género literario * | Lista (opciones no visibles) |
| Tipo * | Lista (botones de opción): Cápsulas de video, Video |
| Enfoque diferencial | Sí/No (casilla) |
| Ruta de circulación propuesta (Evidencia de alianzas para la difusión del contenido) * | Lista (opciones no visibles) |
| Proyecto de investigación * | Lista de proyectos registrados; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Descripción del público objetivo * | Texto largo (máx. 4000) |
| Conceptualización del formato * | Texto largo (máx. 4000) |
| Descripción del género en el que se enmarca * | Texto largo (máx. 4000) |
| Lineamientos conceptuales * | Texto largo (máx. 4000) |
| Referentes creativos * | Texto largo (máx. 4000) |
| Características técnicas * | Texto largo (máx. 4000) |
| Estructura narrativa * | Texto largo (máx. 4000) |
| Soporte: Certificación de alianza estratégica para la producción y/o circulación del contenido * | Archivo adjunto (Adjuntar / Borrar) |

### Producciones de contenido digital recursos gráficos

Ruta: Divulgación pública de la ciencia › Producciones de contenido digital › Recursos gráficos › Crear.
Cubre infografías y videografías.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Fecha de presentación: Año * | Lista («Seleccione») |
| Fecha de presentación: Mes * | Lista («Seleccione») |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Medio de verificación * | Texto (con ayuda «i») |
| Tipo * | Lista (botones de opción): Infografía, Videografía |
| Público objetivo * | Lista desplegable tipo botón, posiblemente selección múltiple (opciones no visibles) |
| Género literario * | Lista (opciones no visibles) |
| Ruta de circulación propuesta (Evidencia de alianzas para la difusión del contenido) * | Lista (opciones no visibles) |
| Enfoque diferencial | Sí/No (casilla) |
| Proyecto de investigación * | Lista de proyectos registrados; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Descripción del público objetivo * | Texto largo (máx. 4000) |
| Conceptualización del formato * | Texto largo (máx. 4000) |
| Descripción del género en el que se enmarca * | Texto largo (máx. 4000) |
| Lineamientos conceptuales * | Texto largo (máx. 4000) |
| Referentes creativos * | Texto largo (máx. 4000) |
| Características técnicas * | Texto largo (máx. 4000) |
| Estructura narrativa * | Texto largo (máx. 4000) |
| Soporte: Certificación de alianza estratégica para la producción y/o circulación del contenido * | Archivo adjunto (Adjuntar / Borrar) |

### Producciones de contenido digital sonoro

Ruta: Divulgación pública de la ciencia › Producciones de contenido digital › Sonoro › Crear.
Cubre podcast, cápsulas radiales y programa radial.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Fecha de presentación: Año * | Lista («Seleccione») |
| Fecha de presentación: Mes * | Lista («Seleccione») |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Medio de verificación * | Texto (con ayuda «i») |
| Duración * | Lista (opciones no visibles) |
| Público objetivo * | Lista desplegable tipo botón, posiblemente selección múltiple (opciones no visibles) |
| Género literario * | Lista (opciones no visibles) |
| Tipo * | Lista (botones de opción): Podcast, Cápsulas radiales, Programa radial |
| Ruta de circulación propuesta (Evidencia de alianzas para la difusión del contenido) * | Lista (opciones no visibles) |
| Enfoque diferencial | Sí/No (casilla) |
| Proyecto de investigación * | Lista de proyectos registrados; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Descripción del público objetivo * | Texto largo (máx. 4000) |
| Conceptualización del formato * | Texto largo (máx. 4000) |
| Descripción del género en el que se enmarca * | Texto largo (máx. 4000) |
| Lineamientos conceptuales * | Texto largo (máx. 4000) |
| Referentes creativos * | Texto largo (máx. 4000) |
| Características técnicas * | Texto largo (máx. 4000) |
| Estructura narrativa * | Texto largo (máx. 4000) |
| Soporte: Certificación de alianza estratégica para la producción y/o circulación del contenido * | Archivo adjunto (Adjuntar / Borrar) |

### Divulgación Pública de la Ciencia producción de estrategias y contenidos transmedia

Ruta: Divulgación pública de la ciencia › Producción de estrategias y contenidos transmedia › Crear.
Productos comunicativos que circulan por varias plataformas con una experiencia unificada. No tiene campo «Tipo» ni «Duración»; añade **Componente Transmediático** y **¿Cómo se integra el usuario…?**.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Fecha de presentación: Año * | Lista («Seleccione») |
| Fecha de presentación: Mes * | Lista («Seleccione») |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Medio de verificación * | Texto (con ayuda «i») |
| Público objetivo * | Lista desplegable tipo botón, posiblemente selección múltiple (opciones no visibles) |
| Género literario * | Lista (opciones no visibles) |
| Ruta de circulación propuesta (Evidencia de alianzas para la difusión del contenido) * | Lista (opciones no visibles) |
| Enfoque diferencial | Sí/No (casilla) |
| Proyecto de investigación * | Lista de proyectos registrados; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Descripción del público objetivo * | Texto largo (máx. 4000) |
| Conceptualización del formato * | Texto largo (máx. 4000) |
| Descripción del género en el que se enmarca * | Texto largo (máx. 4000) |
| Componente Transmediático * | Texto largo (máx. 4000) |
| Lineamientos conceptuales * | Texto largo (máx. 4000) |
| Referentes creativos * | Texto largo (máx. 4000) |
| ¿Cómo se integra el usuario dentro de la experiencia? * | Texto largo (máx. 4000) |
| Características técnicas * | Texto largo (máx. 4000) |
| Estructura narrativa * | Texto largo (máx. 4000) |
| Soporte: Certificación de alianza estratégica para la producción y/o circulación del contenido * | Archivo adjunto (Adjuntar / Borrar) |

### Publicaciones editoriales no especializadas

Ruta: Divulgación pública de la ciencia › Publicaciones editoriales no especializadas › Crear.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Fecha de presentación: Año * | Lista («Seleccione») |
| Fecha de presentación: Mes * | Lista («Seleccione») |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Medio de verificación * | Texto (con ayuda «i») |
| Público objetivo * | Lista desplegable tipo botón, posiblemente selección múltiple (opciones no visibles) |
| Género literario * | Lista (opciones no visibles) |
| Tipo * | Lista (opciones no visibles) |
| Ruta de circulación propuesta (Evidencia de alianzas para la difusión del contenido) * | Lista (opciones no visibles) |
| Enfoque diferencial | Sí/No (casilla) |
| Proyecto de investigación * | Lista de proyectos registrados; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Descripción del público objetivo * | Texto largo (máx. 4000) |
| Conceptualización del formato * | Texto largo (máx. 4000) |
| Descripción del género en el que se enmarca * | Texto largo (máx. 4000) |
| Lineamientos conceptuales * | Texto largo (máx. 4000) |
| Referentes creativos * | Texto largo (máx. 4000) |
| Características técnicas * | Texto largo (máx. 4000) |
| Estructura narrativa * | Texto largo (máx. 4000) |
| Soporte: Certificación de alianza estratégica para la producción y/o circulación del contenido * | Archivo adjunto (Adjuntar / Borrar) |

## Producción técnica y tecnológica

Patrón común: cada tipo tiene una pantalla de listado (con filtros, columnas
Nombre, Año, Categoría y acciones Detalles, Editar, Eliminar, más un enlace
«Crear …» o «Registrar …») y un formulario de alta. Las ciudades se eligen con
el enlace «Seleccionar» y las instituciones con el enlace «Buscar». Los campos de
«Fecha» con icono de calendario son fechas completas; los de «Año» y «Mes» son
dos listas (el Mes viene preseleccionado en «Enero»).

Todos los listados de esta sección tienen la misma forma: tabla con filtros por
columna, columnas Detalles, Editar y Eliminar, y un enlace «Crear…» o
«Registrar…» que abre el formulario. Ciudad se elige con el enlace
«Seleccionar» e institución o entidad con «Buscar» (buscadores de CvLAC).

### Carta, Mapa o similares

Ruta: Producción técnica y tecnológica › Carta, mapa o similares › Registrar carta, mapa o similares.
Al guardar se despliegan secretos industriales, palabras clave, coautores, áreas
de conocimiento, sectores de aplicación y reconocimientos. El listado muestra las
columnas Nombre del Producto, Año, Tipo de producto y País.

| Campo | Regla |
|---|---|
| Tipo/Clase | Lista (botones de opción): Aerofotograma (por defecto), Carta, Fotograma, Mapa, Otra |
| Nombre del producto * | |
| Año * | Año y mes (lista de año) |
| Mes | Lista: Enero… |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Institución financiadora | Buscador de CvLAC («Buscar») |
| Tema | |
| El producto tiene | Lista (botones de opción): Ninguno (por defecto), Registro, Patente, Secreto Empresarial |

### Conceptos técnicos

Ruta: Producción técnica y tecnológica › Conceptos técnicos › Registrar concepto técnico.
Al guardar se despliegan documentos, coautores, palabras clave, áreas de
conocimiento, sectores de aplicación y reconocimientos. El propio formulario
pide adjuntar soportes antes de guardar.

| Campo | Regla |
|---|---|
| Título del concepto * | |
| Institución solicitante * | Buscador de CvLAC («Buscar») |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Año solicitud * | Lista de año |
| Mes solicitud * | Lista: Enero… |
| Año envío * | Lista de año |
| Mes envío * | Lista: Enero… |
| Número consecutivo del concepto * | |

Documentos a adjuntar:

| Campo | Regla |
|---|---|
| Copia del oficio remisorio con fecha y número consecutivo | Archivo |
| Soporte de la solicitud del concepto | Archivo |

### Nuevo producto de diseño industrial

Ruta: Producción técnica y tecnológica › Diseños industriales › Crear diseño industrial.
El formulario no anuncia secciones posteriores a guardar. Con «El producto tiene:
Registro» (opción por defecto) aparece la subsección «Información del registro».

| Campo | Regla |
|---|---|
| Nombre del diseño industrial * | |
| Año * | Lista de año |
| Mes | Lista: Enero… |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Institución financiadora | Buscador de CvLAC («Buscar») |
| El producto tiene | Lista (botones de opción): Registro (por defecto), Patente, Secreto Empresarial, Ninguno |

Información del registro:

| Campo | Regla |
|---|---|
| Título de registro * | |
| Número de Registro * | |
| País de obtención | Lista: Colombia (por defecto), … |
| Fecha de Solicitud * | Fecha completa |
| Fecha de Obtención | Fecha completa |
| Gaceta Industrial de Publicación | |
| Nombre del titular * | |
| El producto tiene contrato de: Fabricación | Sí/No |
| El producto tiene contrato de: Explotación | Sí/No |
| El producto tiene contrato de: Comercialización | Sí/No |

### Empresa de base tecnologica

Ruta: Producción técnica y tecnológica › Empresa de base tecnologica › Crear Empresa de base tecnologica.
Al guardar se despliegan coautores, palabras clave, áreas de conocimiento y
reconocimientos. El listado muestra las columnas Empresa de base tecnologica y
Categoría (sin Año).

| Campo | Regla |
|---|---|
| Tipo de empresa * | Lista (botones de opción): Start-up, Spin-off (por defecto) |
| Nombre de la empresa * | |
| NIT o código de registro * | |
| Fecha de registro ante la cámara de comercio * | Fecha completa |
| ¿Tiene productos en el mercado? | Sí/No (por defecto No) |

### Esquema de trazado de circuito integrado

Ruta: Producción técnica y tecnológica › Esquemas de circuitos integrados › Crear Circuito integrado.
Al guardar se despliegan registros, coautores, palabras clave, áreas de
conocimiento, sectores de aplicación y reconocimientos. Con «El producto tiene:
Registro» (por defecto) aparece «Información del registro», igual que en diseño
industrial.

| Campo | Regla |
|---|---|
| Nombre del esquema de circuito integrado * | |
| Año * | Lista de año |
| Mes | Lista: Enero… |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Institución Financiadora | Buscador de CvLAC («Buscar») |
| El producto tiene | Lista (botones de opción): Registro (por defecto), Patente, Secreto Empresarial, Ninguno |

Información del registro:

| Campo | Regla |
|---|---|
| Título de registro * | |
| Número de Registro * | |
| País de obtención | Lista: Colombia (por defecto), … |
| Fecha de Solicitud * | Fecha completa |
| Fecha de Obtención | Fecha completa |
| Gaceta Industrial de Publicación | |
| Nombre del titular * | |
| El producto tiene contrato de: Fabricación | Sí/No |
| El producto tiene contrato de: Explotación | Sí/No |
| El producto tiene contrato de: Comercialización | Sí/No |

### Innovación en procesos, procedimientos y servicios

Ruta: Producción técnica y tecnológica › Innovación en procesos, procedimientos y servicios › Crear innovación.
Al guardar se despliegan coautores, palabras clave, áreas de conocimiento,
patentes y secretos industriales.

| Campo | Regla |
|---|---|
| Nombre de la innovación * | |
| Año * | Lista de año |
| Mes | Lista: Enero… |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Disponibilidad | Lista: Restringido (por defecto), … |
| Institución financiadora | Buscador de CvLAC («Buscar») |
| Valor del Contrato | Texto corto (probablemente número) |
| El producto tiene | Lista (botones de opción): Ninguno (por defecto), Registro, Patente, Secreto Empresarial |

### Innovación generada en la gestión empresarial.

Ruta: Producción técnica y tecnológica › Innovación generada en la gestión empresarial › Crear innovación.
Al guardar se despliegan patentes, secretos empresariales, registros, coautores,
palabras clave, áreas de conocimiento y reconocimientos. Incluye una subsección
«Información del proyecto» para asociar un proyecto de investigación.

| Campo | Regla |
|---|---|
| Tipo de innovación | Lista (botones de opción): Organizacional (por defecto), Empresarial |
| Nombre de la innovación * | |
| Tamaño de la empresa | Lista (botones de opción): Mediana y pequeña (por defecto), Grande |
| Año * | Lista de año |
| Mes | Lista: Enero… |
| Idioma | Lista: Español (por defecto), … |
| País | Lista: Colombia (por defecto), … |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Disponibilidad | Lista: Restringido (por defecto), … |
| Institución financiadora | Buscador de CvLAC («Buscar») |

Información del proyecto:

| Campo | Regla |
|---|---|
| Proyecto de investigación | (ilegible: no se ve el control; el texto remite a un listado y a un enlace «aquí» si el proyecto no está) |
| El producto tiene | Lista (botones de opción): Ninguno (por defecto), Registro, Patente, Secreto Empresarial |

### Nueva raza

Ruta: Producción técnica y tecnológica › Nueva variedad › Nuevas razas › Crear Nueva raza.
Al guardar se despliegan registros, coautores, palabras clave, áreas de
conocimiento, sectores de aplicación y reconocimientos.

| Campo | Regla |
|---|---|
| Nombre de la nueva raza * | |
| Fecha de solicitud: Año * | Lista de año |
| Fecha de solicitud: Mes * | Lista: Enero… |
| Fecha de obtención: Año | Lista de año |
| Fecha de obtención: Mes | Lista: Enero… |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Acto administrativo del ICA | |
| Institución | Buscador de CvLAC («Buscar») |
| El producto tiene | Lista (botones de opción): Ninguno (por defecto), Registro, Patente, Secreto Empresarial |

### Poblaciones mejoradas de razas pecuarias

Ruta: Producción técnica y tecnológica › Nueva variedad › Poblaciones mejoradas de razas pecuarias › Crear.
No anuncia secciones posteriores a guardar; los soportes se adjuntan en el mismo
formulario. El listado usa otro estilo (Mostrar N registros, Buscar, columnas
Nombre, Año, Categoría).

| Campo | Regla |
|---|---|
| Nombre de la raza mejorada * | |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Año * | Lista de año |
| Mes * | Lista: Enero… |
| Número o consecutivo del certificado del Ministerio de Agricultura * | |

Documentos a adjuntar:

| Campo | Regla |
|---|---|
| Certificación del registro de la raza mejorada emitido por el Ministerio de Agricultura | Archivo |
| Catálogo de reproductores con mérito genético superior / Evaluación y estimadores de tendencia genética con el impacto positivo de las características mejoradas a través de varias generaciones | Archivo |

### Variedad Vegetal

Ruta: Producción técnica y tecnológica › Nueva variedad › Variedades Vegetales › Crear variedad vegetal.
Al guardar se despliegan registros, coautores, palabras clave, áreas de
conocimiento, sectores de aplicación y reconocimientos.

| Campo | Regla |
|---|---|
| Nombre de la variedad * | |
| Tipo de ciclo | Lista (botones de opción): Largo, Corto (ninguna marcada por defecto) |
| Fecha de solicitud: Año * | Lista de año |
| Fecha de solicitud: Mes * | Lista: Enero… |
| Fecha de obtención: Año | Lista de año |
| Fecha de obtención: Mes | Lista: Enero… |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Institución | Buscador de CvLAC («Buscar») |
| Sitio web (URL) | |
| El producto tiene | Lista (botones de opción): Ninguno (por defecto), Registro, Patente, Secreto Empresarial |

### Nuevo registro científico

Ruta: Producción técnica y tecnológica › Nuevo registro científico › Crear nuevo registro científico.
Pide adjuntar el **certificado de nuevo registro científico**. El texto del
formulario no anuncia secciones posteriores a guardar (coautores, palabras
clave, etc.). Listado: Nombre del producto, Año, Categoría.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Fecha de obtención * — Mes | Lista: Enero… (meses) |
| Fecha de obtención * — Año | Lista de años («Seleccione») |
| Ciudad | Buscador de CvLAC («Seleccionar») |

Base de datos donde está incluido el registro:

| Campo | Regla |
|---|---|
| Nombre * | |
| Sitio web (URL) * | |
| Institución que emite el registro * | Buscador de CvLAC |
| Institución certificadora * | Buscador de CvLAC |
| ¿El registro ha sido publicado en un artículo científico? | Sí/No (por defecto Sí) |
| Artículo de investigación | Lista de los artículos del currículo («[Seleccione]»); enlace «aquí» si el artículo no está en la lista |
| Descripción del nuevo registro científico | Texto largo |
| Certificado de nuevo registro científico | Archivo adjunto |

### Planta piloto

Ruta: Producción técnica y tecnológica › Planta piloto › Crear planta piloto.
Tras guardar se despliegan opciones para registrar **patentes, secretos
empresariales, coautores, palabras clave, áreas de conocimiento y
reconocimientos**. Listado: Nombre de la planta, Año, Categoría.

| Campo | Regla |
|---|---|
| Nombre de la planta piloto * | |
| Año * | Lista de años |
| Mes | Lista: Enero… (meses) |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Disponibilidad | Lista: Restringido… (por defecto Restringido; otras opciones no visibles) |
| Nombre comercial del producto | |
| Institución financiadora * | Buscador de CvLAC |
| El producto tiene | Lista: Ninguno (por defecto), Registro, Patente, Secreto empresarial (botones de opción) |

### Producto nutracéutico

Ruta: Producción técnica y tecnológica › Producto nutracéutico › Crear.
Cubre alimento, medicamento y cosmética. Pide adjuntar el **soporte de
certificación del INVIMA** y el **soporte con especificación del proceso
científico y tecnológico** para obtener el producto. El texto no anuncia
secciones posteriores a guardar. Listado: Nombre, Año, Categoría.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Fecha de obtención del registro del INVIMA * | Fecha completa (calendario) |
| País de obtención * | Lista de países (por defecto Colombia) |
| Titular del registro * | |
| Número de registro * | |
| Proyecto de investigación * | Lista de los proyectos del currículo («[Seleccione]»); casilla si el proyecto no está en la lista |
| Soporte de certificación del INVIMA | Archivo adjunto |
| Soporte con especificación de proceso científico y tecnológico para la obtención del producto | Archivo adjunto |

### Otros productos tecnológicos

Ruta: Producción técnica y tecnológica › Producto tecnológico › Registrar producto tecnológico.
Tras guardar se despliegan opciones para registrar **coautores, palabras
clave, áreas de conocimiento, secretos empresariales y reconocimientos**.
Listado: Nombre del producto, Año, Tipo de producto.

| Campo | Regla |
|---|---|
| Tipo producto tecnológico | Lista: Gen clonado (por defecto), Base de datos de referencia para investigación, Colección biológica de referencia con información sistematizada, Otro |
| Nombre del producto * | |
| Año * | Lista de años |
| Mes | Lista: Enero… (meses) |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Disponibilidad | Lista: Restringido… |
| Nombre comercial del producto | |
| Institución financiadora | Buscador de CvLAC |
| El producto tiene | Lista: Ninguno (por defecto), Registro, Patente, Secreto empresarial |

### Prototipo

Ruta: Producción técnica y tecnológica › Prototipo › Registrar prototipo.
Prototipo industrial o de servicios. Tras guardar se despliegan opciones para
registrar **coautores, palabras clave, áreas de conocimiento, sectores de
aplicación y reconocimientos**. Listado: Nombre del prototipo, Año, Categoría.

| Campo | Regla |
|---|---|
| Tipo de prototipo * | Lista: Industrial (por defecto), Servicios |
| Nombre del prototipo * | |
| Año * | Lista de años |
| Mes | Lista: Enero… (meses) |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Disponibilidad | Lista: Restringido… |
| (tramo no capturado) | (ilegible) |
| Institución financiadora * | Buscador de CvLAC |
| El producto tiene | Lista: Ninguno (por defecto), Registro, Patente, Secreto empresarial |

### Norma, regulación y legislación

Ruta: Producción técnica y tecnológica › Regulación, norma, reglamento y legislación › Norma, regulación y legislación › Crear norma y regulación.
Tras guardar se despliegan opciones para agregar **coautores, palabras clave,
áreas de conocimiento y reconocimientos**. Listado: Norma y reglamento,
Categoría.

| Campo | Regla |
|---|---|
| Norma, regulación o legislación * | Lista: Acto legislativo, Ambiental o de salud (por defecto), Educativa, Guía de manejo clínico forense, Guía de práctica clínica, Manuales y modelos de atención a víctimas, Protocolo de atención a pacientes, Proyecto de ley, Social, Técnica |
| Nombre de la norma/regulación * | |
| Mes | Lista: Enero… (meses) |
| Año * | Lista de años |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Ámbito * | Lista («[Seleccione]»; opciones no visibles) |
| Entidad que la emitió * | Buscador de CvLAC |
| Objeto | Texto largo |

### Protocolos de vigilancia epidemiológica

Ruta: Producción técnica y tecnológica › Regulación, norma, reglamento y legislación › Protocolo de vigilancia epidemiológica › Registrar protocolo de vigilancia epidemiológica.
Pide adjuntar el **soporte con el protocolo y la certificación del ente
emisor**. Tras guardar se despliegan opciones para registrar **documentos,
coautores, palabras clave, áreas de conocimiento, sectores de aplicación y
reconocimientos**. Listado: Nombre del protocolo, Año, Categoría.

| Campo | Regla |
|---|---|
| Título del protocolo * | |
| Año * | Lista de años |
| Mes * | Lista: Enero… (meses) |
| Ciudad * | Buscador de CvLAC («Seleccionar») |
| Institución emisora del protocolo de vigilancia * | Buscador de CvLAC |
| Soporte con el protocolo y la certificación del ente emisor | Archivo adjunto |

### Reglamento técnico

Ruta: Producción técnica y tecnológica › Regulación, norma, reglamento y legislación › Reglamento técnico › Crear reglamento técnico.
El listado aclara que aquí van los estándares mínimos de calidad en la práctica
forense, nacional e internacional, asociados a violaciones de derechos humanos y
derecho internacional humanitario. Tras guardar se despliegan opciones para
agregar **registros, coautores, palabras clave, áreas de conocimiento y
reconocimientos**. Listado: Reglamento técnico, Categoría.

| Campo | Regla |
|---|---|
| Nombre del reglamento técnico * | |
| Mes | Lista: Enero… (meses) |
| Año * | Lista de años |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Ámbito * | Lista («[Seleccione]»; opciones no visibles) |
| Sitio web (URL) | |
| Disponibilidad | Lista: Restringido… |
| Entidad o institución que la emitió | Buscador de CvLAC |
| El producto tiene | Lista: Ninguno (por defecto), Registro, Patente, Secreto empresarial |

### Signos distintivos

Ruta: Producción técnica y tecnológica › Signos distintivos › Crear signo distintivo.
El texto solo dice que al guardar se despliegan los datos diligenciados; no
anuncia coautores ni otras secciones. No pide adjuntos. Listado: Signo
distintivo, Año de obtención, Tipo de producto, Categoría.

| Campo | Regla |
|---|---|
| Título del registro (denominación) * | |
| Número del registro del signo distintivo * | |
| Nombre del titular * | |
| Año de obtención * | Lista de años |
| Mes | Lista: Enero… (meses) |
| País | Lista de países (por defecto Colombia) |
| Tipo de signo distintivo | Lista: Marcas… (otras opciones no visibles) |
| Descripción de las condiciones de uso * | Texto largo |

### Software

Ruta: Producción técnica y tecnológica › Software › Crear software.
Tras guardar se despliegan opciones para registrar **patentes, secretos
empresariales, registros, coautores, palabras clave, áreas de conocimiento,
sectores de aplicación y reconocimientos**. Es el formulario más largo de las capturas:
con «El producto tiene: Registro» (opción por defecto) muestra el bloque
«Información del registro». Listado: Software, Año, Categoría.

| Campo | Regla |
|---|---|
| Tipo de software | Lista: Computacional (por defecto), Multimedia, Otra |
| Nombre del software * | |
| Año * | Lista de años |
| Mes | Lista: Enero… (meses) |
| Ciudad | Buscador de CvLAC («Seleccionar») |
| Disponibilidad | Lista: Restringido… |
| Sitio web (URL) | |
| Nombre comercial del producto | |
| El producto tiene | Lista: Registro (por defecto), Patente, Secreto empresarial, Ninguno |

Información del registro:

| Campo | Regla |
|---|---|
| Título de registro * | |
| Número de registro * | |
| País de obtención | Lista de países (por defecto Colombia) |
| Fecha de solicitud * | Fecha completa (calendario) |
| Fecha de obtención | Fecha completa (calendario) |
| Gaceta industrial de publicación | |
| Nombre del titular * | |
| Contrato de fabricación | Sí/No |
| Contrato de explotación | Sí/No |
| Contrato de comercialización | Sí/No |

Información del proyecto:

| Campo | Regla |
|---|---|
| Proyecto de investigación | Enlace «aquí» si el proyecto no está en la lista; control de selección no visible en la captura |
| Código o número de contrato | |
| Número del radicado del informe técnico | |

Información entidad financiadora:

| Campo | Regla |
|---|---|
| Institución financiadora | Buscador de CvLAC |
| Análisis * | Texto largo |
| Diseño * | Texto largo |
| Implementación * | Texto largo |
| Validación * | Texto largo |
| Plataforma | Texto largo |
| Ambiente | Texto largo |

## Apropiación social del conocimiento

Los cuatro formularios PASC comparten la misma base: nombre, fecha de
presentación (año y mes), medio de verificación, licencia Creative Commons u
Open Data Commons, tipo de formato (casillas), proyecto de investigación,
objetivos, metodología y resultados obtenidos. Cambian uno o dos campos
propios y la certificación que se adjunta. Ninguno anuncia secciones
posteriores a «Guardar» (coautores, palabras clave, etc.).

El listado de cada formulario tiene las columnas Nombre del proceso (o Nombre
del producto), Año, Detalles, Editar y Eliminar, y el enlace «Crear».

Opciones de **Tipo de formato** (casillas, comunes a los cuatro formularios):
XML marked-up text (.xml), Rich Text Format (.rtf), TIFF 6.0 uncompressed
(.tif), Audio Interchange File Format (.aif), MPEG-4 (.mp4), OpenDocument Text
(.odt), Keyhole Mark-up Language (.kml), MPEG-1 Audio Layer 3 (.mp3), Waveform
Audio Format (.wav), AVCHD video (.avchd), Free Lossless Audio Codec (FLAC)
(.flac), MS Excel (.xls/.xlsx), MS Access (.accdb), dBase (.dbf), OpenDocument
Spreadsheet (.ods), PDF/UA, PDF/A, PDF (.pdf), XHTML or HTML (.xhtml, .html),
plain text (.txt), JPEG (.jpeg, .jpg, .jp2), GIF (.gif), RAW image format
(.raw), Photoshop files (.psd), BMP (.bmp), PNG (.png), ESRI Geodatabase format
(.mdb), MapInfo Interchange Format (.mif), Adobe Illustrator (.ai), CAD data
(.dxf or .svg), NUD*IST, NVivo, ATLAS.ti, OGG video (.ogv, .ogg), motion JPEG
2000 (.mj2). Son 34 opciones.

### Proceso de apropiación social del Conocimiento para el fortalecimiento de cadenas productivas

Ruta: Proceso de apropiación social del conocimiento (PASC) › Fortalecimiento
de cadenas productivas.
Es el único formulario PASC con límite de 3980 caracteres en los textos largos
(los demás tienen 4000). Se adjunta la certificación de la agremiación.

| Campo | Regla |
|---|---|
| Nombre del proceso * | |
| Fecha de presentación: Año *, Mes * | Año y mes (dos listas) |
| Medio de verificación * | Texto corto, con ayuda (i) |
| Tipo de empresas donde se desarrolla el proceso de apropiación social * | Lista (opciones no visibles en la captura) |
| Licencia Creative Commons u Open Data Commons del contenido * | Lista (opciones no visibles), con ayuda (i) |
| Tipo de formato * | Varios (selección múltiple): ver lista común arriba |
| Proyecto de investigación * | Lista de proyectos ya registrados en CvLAC; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Objetivos * | Texto largo (máx. 3980), con ayuda (i) |
| Metodología * | Texto largo (máx. 3980), con ayuda (i) |
| Resultados obtenidos * | Texto largo (máx. 3980), con ayuda (i) |
| Descripción del fortalecimiento de la práctica productiva y cadena productiva * | Texto largo (máx. 3980), con ayuda (i) |
| Descripción de la variable de productividad que se afectó positivamente * | Texto largo (máx. 3980), con ayuda (i) |
| Documento: Certificación emitida por la agremiación sobre su vinculación al proyecto de investigación * | Archivo adjunto (enlaces Adjuntar / Borrar), con ayuda (i) |

### Proceso de apropiación social del Conocimiento para el fortalecimiento o solución de asuntos de interés social

Ruta: Proceso de apropiación social del conocimiento (PASC) › Fortalecimiento
o solución de asuntos de interés social.
El listado lleva una nota de CvLAC: en esta sección se registran los procesos
relacionados con **semilleros de investigación** y demás estrategias
pedagógicas. Se adjunta la certificación de la comunidad u organización que
avala el proyecto.

| Campo | Regla |
|---|---|
| Nombre del proceso * | |
| Fecha de presentación: Año *, Mes * | Año y mes (dos listas) |
| Medio de verificación * | Texto corto, con ayuda (i) |
| Licencia Creative Commons u Open Data Commons del contenido * | Lista (opciones no visibles), con ayuda (i) |
| Tipo de formato * | Varios (selección múltiple): ver lista común arriba |
| Proyecto de investigación * | Lista de proyectos ya registrados en CvLAC; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Objetivos * | Texto largo (máx. 4000), con ayuda (i) |
| Metodología * | Texto largo (máx. 4000), con ayuda (i) |
| Resultados obtenidos * | Texto largo (máx. 4000), con ayuda (i) |
| Descripción del fortalecimiento, la solución o el mejoramiento de la práctica social * | Texto largo (máx. 4000) |
| Documento: Certificación emitida por la comunidad y/u organización pública o privada que avala el proyecto * | Archivo adjunto (Adjuntar / Borrar), con ayuda (i) |

### Proceso de Apropiación Social del Conocimiento para la generación de insumos de política pública y normatividad

Ruta: Proceso de apropiación social del conocimiento (PASC) › Generación de
insumos de política pública y normatividad.
Se adjunta la certificación de la entidad que adopta o usa el documento.

| Campo | Regla |
|---|---|
| Nombre del proceso * | |
| Fecha de presentación: Año *, Mes * | Año y mes (dos listas) |
| Medio de verificación * | Texto corto, con ayuda (i) |
| Licencia Creative Commons u Open Data Commons del contenido * | Lista (opciones no visibles), con ayuda (i) |
| Documento o acto normativo con aplicación a nivel * | Lista (opciones no visibles) |
| Tipo de formato * | Varios (selección múltiple): ver lista común arriba |
| Proyecto de investigación * | Lista de proyectos ya registrados en CvLAC; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Objetivos * | Texto largo (máx. 4000), con ayuda (i) |
| Metodología * | Texto largo (máx. 4000), con ayuda (i) |
| Resultados obtenidos * | Texto largo (máx. 4000), con ayuda (i) |
| Descripción del insumo para el diseño, justificación o modificación del instrumento de política pública o normatividad * | Texto largo (máx. 4000) |
| Documento: Certificación emitida por la entidad que adopta y/o usa el documento * | Archivo adjunto (Adjuntar / Borrar), con ayuda (i) |

### Proceso de apropiación social del Conocimiento resultado del trabajo conjunto entre un Centro de Ciencia y un grupo de investigación

Ruta: Proceso de apropiación social del conocimiento (PASC) › Trabajo conjunto
entre un centro de ciencia y un grupo de investigación.
El listado se titula «Productos de apropiación social del conocimiento
resultado del trabajo conjunto…» y su primera columna es «Nombre del
producto». Se adjunta la certificación del centro de ciencia.

| Campo | Regla |
|---|---|
| Nombre del proceso * | |
| Fecha de presentación: Año *, Mes * | Año y mes (dos listas) |
| Nombre del centro de ciencia participante * | Buscador de CvLAC (enlace «Buscar») |
| Medio de verificación * | Texto corto, con ayuda (i) |
| Licencia Creative Commons u Open Data Commons del contenido * | Lista (opciones no visibles), con ayuda (i) |
| Tipo de formato * | Varios (selección múltiple): ver lista común arriba |
| Proyecto de investigación * | Lista de proyectos ya registrados en CvLAC; casilla «Si el proyecto no se encuentra en el listado, haga clic aquí» |
| Objetivos * | Texto largo (máx. 4000), con ayuda (i) |
| Metodología * | Texto largo (máx. 4000), con ayuda (i) |
| Resultados obtenidos * | Texto largo (máx. 4000), con ayuda (i) |
| Estrategias pedagógicas, educomunicativas, artísticas, culturales, comunicativas que se desarrollaron durante la investigación * | Texto largo (máx. 4000) |
| Documento: Certificación del centro de ciencia de su participación en el proyecto de investigación y de la participación del grupo de investigación * | Archivo adjunto (Adjuntar / Borrar), con ayuda (i) |

## Investigación + creación

Los listados de esta sección tienen enlace «Ayuda relacionada» (video), filtros
por columna y paginación de 15 registros.

### Empresas creativas y culturales

Ruta: Productos de investigación + Creación › Empresas creativas y culturales.
Al guardar se despliegan las opciones para registrar coautores, palabras
clave, áreas de conocimiento y reconocimientos. Los dos soportes se cargan con
un selector de archivo («Elegir archivo») y no llevan asterisco. El listado
muestra Empresas Creativas y Culturales y Categoría.

| Campo | Regla |
|---|---|
| Nombre de la empresa creativa y cultural * | |
| NIT o Código registro * | |
| Fecha de registro ante la cámara de comercio * | Fecha completa (calendario) |
| Disciplina o ámbito de origen * | Lista («Seleccione una área de conocimiento»; opciones no visibles) |
| ¿Tiene productos en el mercado? | Sí/No (por defecto No) |
| Documento: Certificación de cámara de comercio | Archivo adjunto |
| Documento: Certificación institucional describiendo el campo creativo de la empresa creada | Archivo adjunto |

### Eventos artísticos

Ruta: Productos de investigación + Creación › Eventos artísticos.
Al guardar se despliegan las opciones para registrar investigadores,
comunidades e instituciones participantes. El listado muestra Nombre del
evento y Fecha de inicio; el enlace es «Crear evento artístico».

| Campo | Regla |
|---|---|
| Nombre del Evento * | |
| Fecha de inicio * | Fecha completa (calendario) |
| Fecha fin | Fecha completa (calendario) |
| Rol * | Lista («Seleccione un rol»; opciones no visibles) |
| Descripción del evento | Texto largo (sin límite visible) |

### Obra o producto

Ruta: Productos de investigación + Creación › Obras o productos.
Tiene dos bloques: los datos de la obra y la subsección «Instancia de
valoración de la obra». Se adjunta el documento soporte o catálogo de la
instancia de valoración con un selector de archivo. El listado muestra Nombre
del Producto, Año y Categoría.

| Campo | Regla |
|---|---|
| Naturaleza de la obra | Solo texto explicativo (permanente, procesual o efímera, según el anexo 3 del documento conceptual de MinCiencias) y enlace «Consultar documento»; no se ve control para elegirla |
| Disciplina o ámbito de origen * | Lista («Seleccione una área de conocimiento»; opciones no visibles) |
| Nombre de la obra * | |
| Fecha de creación * | Año y mes (dos listas; el mes arranca en «Enero») |
| Técnica o formato | |
| Título del proyecto o investigación * | Lista de proyectos ya registrados en CvLAC; enlace «aquí» si el proyecto no está en el listado |

Instancia de valoración de la obra:

| Campo | Regla |
|---|---|
| Nombre del espacio o evento * | |
| Tipo del espacio o evento * | Lista (opciones no visibles) |
| Entidad convocante 1 * | Buscador de CvLAC (enlace «Seleccionar») |
| Entidad convocante 2 | Buscador de CvLAC (enlace «Seleccionar») |
| Fecha de presentación * | Fecha completa (calendario) |
| Año de creación espacio/evento * | Lista (año) |
| Ámbito * | Lista (opciones no visibles) |
| Distinción obtenida * | Lista (opciones no visibles) |
| Mecanismo de selección * | Lista (opciones no visibles) |
| Dirección web | |
| Documento: Documento soporte o catálogo publicado por la instancia de valoración | Archivo adjunto |

### Registro de acuerdo de licencia

Ruta: Productos de investigación + Creación › Registro de acuerdo de licencia.
La página se titula «Obra o producto» y repite el bloque de datos de la obra;
debajo va la subsección «Registro de acuerdo de licencia». No se ve sección de
documentos a adjuntar. El listado («Registros de acuerdo de licencia») muestra
Nombre del Producto, Año y Categoría.

| Campo | Regla |
|---|---|
| Naturaleza de la obra | Solo texto explicativo y enlace «Consultar documento» (igual que en Obra o producto) |
| Disciplina o ámbito de origen * | Lista («Seleccione una área de conocimiento») |
| Nombre de la obra * | |
| Fecha de creación * | Año y mes (dos listas; el mes arranca en «Enero») |
| Técnica o formato | |
| Título del proyecto o investigación * | Lista de proyectos ya registrados en CvLAC; enlace «aquí» si no está |

Registro de acuerdo de licencia:

| Campo | Regla |
|---|---|
| Institución u organización que tiene la licencia * | Buscador de CvLAC (enlace «Seleccionar») |
| Fecha de otorgamiento de la licencia * | Fecha completa (calendario) |
| Número de registro de la Dirección Nacional de Derechos de Autor * | |
| Ciudad * | Buscador de CvLAC (enlace «Búsqueda y Selección») |
| ¿Cuenta con contrato para la comercialización o explotación del producto? | Sí/No (por defecto No) |

### Talleres de creación

Ruta: Productos de investigación + Creación › Talleres de creación.
Sirve para residencias, talleres y laboratorios de creación. Al guardar se
despliegan las opciones para registrar investigadores, comunidades e
instituciones participantes. El listado muestra Nombre del taller y Tipo del
taller; el enlace es «Crear Taller de creación».

| Campo | Regla |
|---|---|
| Tipo de evento * | Opción única: Taller, Residencia, Laboratorio |
| Nombre del Evento * | |
| Fecha de inicio * | Fecha completa (calendario) |
| Fecha fin | Fecha completa (calendario) |
| Ámbito * | Lista (opciones no visibles) |
| Rol | Lista («Seleccione un rol»; opciones no visibles) |
| Distinción obtenida * | Lista (opciones no visibles) |
| Mecanismo de selección * | Lista (opciones no visibles) |
| Lugar de Realización | |
| Descripción del evento | Texto largo (sin límite visible) |

## Actividades de formación

### Trabajos dirigidos/Tutorías

Ruta: Actividades de formación › Trabajo dirigido/Tutorías › Crear.
Al guardar se despliegan opciones para registrar co-directores, palabras clave, áreas de conocimiento y reconocimientos. Antes de guardar tiene un bloque «PERSONAS» con el enlace «Registrar personas» (orientados).

| Campo | Regla |
|---|---|
| Tipo de producto | Opción única (botones de radio): Tesis de doctorado, Trabajo de grado de maestría o especialidad clínica, Trabajo de grado de pregrado, Monografía de conclusión de curso de perfeccionamiento / especialización, Iniciación científica, Trabajos dirigidos / Tutorías de otro tipo |
| Nombre del trabajo dirigido/tutoría * | |
| Fecha de inicio * | Año y mes (dos listas; el asterisco está en el grupo) |
| Fecha de fin | Año y mes (Mes arranca en «Seleccione un mes») |
| Tipo Orientación | Lista: Tutor/director principal, … |
| Número de Páginas | Número |
| Institución donde el estudiante desarrolló el trabajo. * | Buscador de CvLAC (enlace «Seleccionar») |
| Programa académico * | Buscador de CvLAC (enlace «Seleccionar programa académico») |
| Valoración de la tesis | Lista (arranca en «Seleccione una valoración»; opciones no visibles) |
| Personas | Enlace «Registrar personas» |

### Curso de corta duración dictado

Ruta: Actividades de formación › Curso de corta duración › Crear.
Al guardar se despliegan opciones para registrar coautores, palabras clave, áreas de conocimiento y reconocimientos. El formulario no muestra la frase sobre campos obligatorios, pero marca con asterisco Nombre y Año.

| Campo | Regla |
|---|---|
| Nivel del Programa Académico | Opción única (botones de radio): Extensión Extracurricular, Perfeccionamiento, Especialización, Otro |
| Nombre del producto * | |
| Año * | Lista de años |
| Mes | Lista de meses: Enero, … |
| Idioma | Lista: Español, … |
| País | Lista: Colombia, … |
| Medio de divulgación | Lista: Papel, … |
| Sitio web (URL) | |
| DOI (Digital Object Identifier) | |

Subsección «Detalle»:

| Campo | Regla |
|---|---|
| Ciudad/Municipio | Buscador de CvLAC (enlace «Seleccionar») |
| Participación de los Autores | Lista: Docente, … |
| Duración (semanas) | Número |
| Finalidad | |
| Lugar | |
| Institución financiadora | Buscador de CvLAC (enlace «Seleccionar») |

### Asesoría al programa ondas

Ruta: Actividades de formación › Asesoría al programa Ondas › Crear.
No anuncia secciones posteriores a guardar.

| Campo | Regla |
|---|---|
| Nombre del proyecto del programa ondas * | |
| Institución donde se realiza * | Buscador de CvLAC (enlace «Seleccionar») |
| Ciudad/Municipio * | Buscador de CvLAC (enlace «Seleccionar») |
| Fecha inicio * | Fecha completa (selector de calendario) |
| Fecha fin | Fecha completa (selector de calendario) |
| Participó en feria | Lista: Nacional, … |
| Nombre de las ferias | Texto largo |
| Resultados de la asesoría | Texto largo |

## Actividades como evaluador

### Jurado/Comisión evaluadora de trabajo de grado

Ruta: Actividades como evaluador › Jurado/Comisión evaluadora de trabajo de grado y Tesis › Crear.
Al guardar se despliegan opciones para registrar palabras clave, coautores, áreas de conocimiento, sectores de aplicación, reconocimientos y comunidades.

| Campo | Regla |
|---|---|
| Nivel | Lista: Pregrado, … |
| Tipo de trabajo presentado | Lista: Proyecto de Grado/Tesis, … |
| Título del trabajo * | |
| Año * | Lista de años |
| Mes | Lista de meses: Enero, … |
| Idioma | Lista: Español, … |
| País | Lista: Colombia, … |
| Medio de divulgación | Lista: Papel, … |
| Sitio web (URL) | |
| DOI (Digital Object Identifier) | Texto con ejemplo de formato `10.1145/1067268` |
| Nombre del Orientado | |
| Institución * | Buscador de CvLAC (enlace «Seleccionar») |
| Programa Académico * | Buscador de CvLAC (enlace «Seleccionar programa académico») |

### Par evaluador

Ruta: Actividades como evaluador › Par evaluador › Crear.
No anuncia secciones posteriores a guardar.

| Campo | Regla |
|---|---|
| Ámbito | Lista: Nacional, … |
| Par evaluador de * | Lista (arranca en «Seleccione»; opciones no visibles) |
| Año * | Lista de años |
| Mes | Lista de meses: Enero, … |

### Par evaluador Minciencias

Ruta: Actividades como evaluador › Par evaluador MinCiencias.
No es un formulario de captura: es una página informativa. Para aparecer en el Servicio de Información de Evaluadores Pares Reconocidos del SNCTeI hay que tener registradas las áreas de actuación; si no hay, muestra «No ha indicado sus áreas de actuación» con el enlace «Registrar», que lleva a Datos generales › Áreas de actuación.

| Campo | Regla |
|---|---|
| (sin campos propios) | Enlace a Áreas de actuación |

### Participación en comité de evaluación

Ruta: Actividades como evaluador › Participación en comité de evaluación › Crear.
Al guardar se despliegan opciones para registrar palabras clave, coautores, áreas de conocimiento, sectores de aplicación, reconocimientos y comunidades.

| Campo | Regla |
|---|---|
| Tipo | Opción única (botones de radio): Profesor titular, Concurso docente, Jefe de cátedra, Evaluación de cursos, Acreditación de programas, Asignación de becas, Otra |
| Nombre del producto * | |
| Año * | Lista de años |
| Mes | Lista de meses: Enero, … |
| Idioma | Lista: Español, … |
| País | Lista: Colombia, … |
| Medio de divulgación | Lista: Papel, … |
| Sitio web (URL) | |
| DOI (Digital Object Identifier) | Texto con ejemplo de formato `10.1145/1067268` |
| Institución | Buscador de CvLAC (enlace «Seleccionar») |

## Otros datos y reconocimientos

### Áreas de Conocimiento

Ruta: Datos generales › Áreas de actuación.
Lista ordenable de áreas de conocimiento de la actuación profesional: botones Añadir y Quitar, flechas para subir o bajar por relevancia, y botón Aceptar. Incluye un enlace al Servicio de Información de Evaluadores Pares Reconocidos del SNCTeI (ver «Par evaluador Minciencias»).

| Campo | Regla |
|---|---|
| Áreas de conocimiento | Varios (lista ordenable; se añaden con «Añadir», probablemente desde el buscador de áreas de CvLAC) |

### Estancia posdoctoral

Ruta: Datos generales › Estancias posdoctorales › Crear.
Al guardar se despliegan opciones para registrar palabras clave, áreas de conocimiento y sectores de aplicación.

| Campo | Regla |
|---|---|
| Institución * | Buscador de CvLAC (enlace «Seleccionar») |
| Programa Académico * | Buscador de CvLAC (enlace «Seleccionar») |
| Municipio * | Buscador de CvLAC (enlace «Seleccionar») |
| Título de la investigación postdoctoral realizada * | |
| Fecha de Inicio * | Año y mes (orden en pantalla: mes, luego año) |
| Fecha de finalización | Año y mes (Mes arranca en «[Seleccione un mes]») |
| Productos desarrollados en la estancia posdoctoral | Texto largo |
| Si no ha concluido, indique el tiempo que lleva la estancia posdoctoral | Número + Lista de unidad de tiempo (arranca en «Seleccione un tipo de unidad tiempo»; opciones no visibles) |
| ¿Becado? | Sí/No (botones de radio; por defecto No) |

### Demás trabajos

Ruta: Producción técnica › Demás trabajos › Crear Demás Trabajos.
El listado se titula «Demás Trabajos» (producción técnica) y tiene columnas Artículo, Año, Detalles, Editar, Eliminar. Al guardar se despliegan opciones para registrar palabras clave, coautores, áreas de conocimiento, sectores de aplicación y reconocimientos.

| Campo | Regla |
|---|---|
| Nombre del producto * | |
| Año * | Lista de años |
| Mes | Lista de meses: Enero, … |
| Idioma | Lista: Español, … |
| Medio de divulgación | Lista: Papel, … |
| Lugar | Buscador de CvLAC (enlace «Seleccionar») |
| Finalidad | |

### Reconocimiento

Ruta: Reconocimientos › Reconocimientos y Premios › Crear reconocimiento.
El listado tiene columnas Reconocimiento, Año, Detalles, Editar, Eliminar. No anuncia secciones posteriores a guardar.

| Campo | Regla |
|---|---|
| Nombre del reconocimiento * | |
| Fecha de obtención * | Año y mes (orden en pantalla: mes «de» año) |
| Institución | Buscador de CvLAC (enlace «Buscar») |
| Ámbito | Lista: Nacional, … |
| ¿Es un reconocimiento interno (otorgado por la institución)? | Sí/No (lista; por defecto No) |

## Lo que las capturas no muestran

Ninguna captura muestra una lista desplegable abierta: de casi todas solo se
conoce la opción por defecto. Tampoco hay capturas de lo que se abre después de
guardar (productos del evento, coautores, palabras clave, áreas, sectores) ni de
lo que despliegan las opciones «Registro», «Patente» o «Secreto empresarial».
Antes de implementar un tipo, conviene completar sus listas con una cuenta de
prueba. Detalle por familia:

### Producción bibliográfica

- **Opciones de las listas:** ninguna captura muestra una lista abierta. Faltan
  las opciones de Ámbito, Medio de circulación (Boletín), Medio de divulgación,
  Lugar de publicación, Idioma, Tipo de libro (Libros de formación) y Proyecto
  de investigación (esta última depende de los proyectos del propio currículo).
- **Lugar de publicación:** en los libros es una lista (por defecto
  «Seleccione»); en Otro capítulo aparece con «Colombia», lo que sugiere una
  lista de países, sin confirmar. En Boletín es caja de texto libre.
- **Disciplina:** caja de texto con botón «Añadir»; no se ve si es texto libre o
  un buscador, ni cómo se muestran las disciplinas añadidas (presumiblemente
  admite varias).
- **Soportes:** no se ve si los archivos adjuntos son obligatorios (no llevan
  asterisco), ni el formato o tamaño permitido. El icono «i» junto a
  «Certificación emitida por el representante legal» no se abrió.
- **Proyecto de investigación (Manuales):** no se ve qué aparece al marcar la
  casilla «Si el proyecto no se encuentra en el listado».
- **Nota científica:** el formulario no dice qué secciones se abren tras guardar
  (coautores, palabras clave, etc.). La columna «Categoría» del listado sugiere
  que CvLAC clasifica la nota, sin ver de dónde sale.
- **Libro de creación:** pide ISSN además de ISBN y ninguno de los dos es
  obligatorio, a diferencia de los otros libros (ISBN *).
- **Otra publicación divulgativa:** Tipo/Clase no lleva asterisco pero tiene
  opción marcada por defecto.
- **Pasos después de guardar:** no hay capturas de las secciones de coautores,
  referencias en revistas/libros, palabras clave, áreas ni reconocimientos de
  estos tipos.

### Circulación y divulgación

- **Evento científico, productos asociados:** no hay ninguna captura de los subformularios de presentación de trabajo, póster ni capítulo de memoria que CvLAC abre tras guardar el evento. No se puede saber qué campos pide cada producto (título, autores, resumen, páginas, ISBN de memorias, etc.), si cada producto tiene sus propios coautores, ni si las casillas del formulario principal son obligatorias para que aparezcan. Hace falta capturar un evento ya guardado con las tres casillas marcadas.
- **Evento científico, instituciones:** solo se ve un par «Tipo de participación de la institución» + «Institución *»; no se ve cómo añadir una segunda institución ni las demás opciones de la lista de tipo de participación (solo «Institución patrocinadora»).
- **Listas sin opciones visibles:** Tipo de evento (por defecto «Otro»), Ámbito (por defecto «Nacional»), Disponibilidad (por defecto «Restringido»), Ubicación de la red (por defecto «Real»), y en Divulgación pública: Público objetivo, Género literario, Tipo (Desarrollos web y Publicaciones editoriales), Componente digital, Duración y Ruta de circulación propuesta. Ninguna captura muestra la lista abierta.
- **Público objetivo:** el control es un botón desplegable distinto de las listas normales; parece de selección múltiple, pero no se confirma.
- **Edición:** el campo «Libro *» se ve con el tipo «Libro» marcado; no se sabe si la etiqueta y el buscador cambian (revista, catálogo…) al elegir otro tipo de producto.
- **Desarrollos web, soportes:** la captura corta la lista de documentos a adjuntar tras el segundo soporte; podría haber más.
- **Consultoría, «El producto tiene»:** no se ve qué campos aparecen al elegir Registro, Patente o Secreto empresarial.
- **Proyecto de investigación:** en Informe de investigación no lleva asterisco y, sin proyectos, muestra un enlace; en Informe técnico y en Divulgación pública es obligatorio y tiene una casilla «si el proyecto no se encuentra en el listado», cuyo efecto (¿campo de texto libre?) no se ve.
- **Secciones tras guardar en Divulgación pública:** el texto de los cinco formularios no anuncia coautores, palabras clave ni áreas; no hay captura de un producto guardado para confirmarlo.
- **Rutas de menú:** las rutas siguen la carpeta de las capturas («Divulgación pública de la ciencia (DP) / Circulación de conocimiento especializado / …»); no hay captura del menú lateral de CvLAC que confirme si «Circulación de conocimiento especializado» cuelga de «Apropiación social» o de «Divulgación pública».

### Producción técnica y tecnológica

- Conceptos técnicos: entre la captura del encabezado (termina en «Número
  consecutivo del concepto») y la de documentos a adjuntar hay un corte; puede
  haber algún campo intermedio no capturado.
- Variedad Vegetal y Carta, mapa o similares: las capturas se cortan entre
  «Institución»/«Institución financiadora» y el campo siguiente («Sitio web» y
  «Tema»); probablemente son contiguos, pero no es seguro.
- Diseño industrial y circuito integrado: no se ve qué subsección aparece al
  elegir Patente o Secreto Empresarial, ni si «Información del registro»
  desaparece con Ninguno. En los demás formularios, con «Ninguno» por defecto,
  no se ve qué campos se despliegan al marcar Registro o Patente.
- Innovación generada en la gestión empresarial: no se ve el control de
  «Proyecto de investigación» (lista o buscador) ni si es obligatorio.
- Opciones completas de «Disponibilidad» (solo se ve «Restringido»), «Idioma» y
  «País de obtención»/«País».
- Si «Valor del Contrato» admite solo números o texto libre.
- Ningún campo de documentos adjuntos lleva asterisco; no se sabe si CvLAC los
  exige al guardar.
- Empresa de base tecnológica: la captura del formulario está recortada arriba;
  la ruta exacta del menú se dedujo del listado.

- **Prototipo:** la captura salta de «Disponibilidad» a «Institución
  financiadora *»; no se ve si hay campos intermedios (por analogía con Planta
  piloto y Otros productos tecnológicos, probablemente «Nombre comercial del
  producto», sin confirmar).
- **Opciones no visibles** de las listas cerradas: Disponibilidad (solo se ve
  «Restringido»), Ámbito (norma y reglamento técnico, solo «[Seleccione]») y Tipo
  de signo distintivo (solo «Marcas»). Mes y Año tampoco se desplegaron.
- **El producto tiene (Registro, Patente, Secreto empresarial):** solo en
  Software se ve el bloque que abre «Registro». No se sabe qué campos abren
  Patente o Secreto empresarial, ni si en Planta piloto, Otros productos
  tecnológicos, Prototipo y Reglamento técnico abren el mismo bloque.
- **Software — Proyecto de investigación:** se ve la etiqueta con el enlace
  «aquí», pero no el control de selección; puede estar oculto hasta que se elija
  algo o faltar en la captura. Tampoco consta si es obligatorio.
- **Software — orden de bloques:** «Análisis», «Diseño», «Implementación»,
  «Validación», «Plataforma» y «Ambiente» aparecen bajo el título «Información
  entidad financiadora», aunque describen el desarrollo del software; se
  respetó el orden de la pantalla.
- **Nuevo registro científico y Producto nutracéutico** no anuncian secciones
  posteriores a guardar (coautores, palabras clave, áreas). No hay captura de
  la vista tras guardar para confirmarlo; tampoco para Signos distintivos.
- **Adjuntos:** no consta si son obligatorios (no llevan asterisco) ni los
  formatos o tamaños admitidos.
- **Nombres de menú:** las rutas usan el nombre de la carpeta de capturas con
  tildes corregidas («Regulación, norma, reglamento y legislación»); las
  capturas no muestran el menú lateral, así que el rótulo exacto del menú no
  está verificado. El formulario de «Producto tecnológico» se titula «Otros
  productos tecnológicos» en CvLAC.
- **Listado de Prototipos:** su texto habla de «protocolos de vigilancia
  epidemiológica»; parece un error de copia de CvLAC, no afecta al formulario.

### Apropiación social e investigación + creación

- Ninguna captura muestra listas desplegables abiertas: no se conocen las
  opciones de Licencia Creative Commons u Open Data Commons, Tipo de empresas
  (cadenas productivas), Documento o acto normativo con aplicación a nivel
  (probablemente local, regional, nacional…, sin confirmar), Disciplina o
  ámbito de origen, Rol (eventos artísticos y talleres), Tipo del espacio o
  evento, Ámbito, Distinción obtenida y Mecanismo de selección.
- No se ve el menú lateral de CvLAC en estas capturas: las rutas se tomaron de
  la carpeta de las capturas. El nombre exacto del menú PASC («Proceso de
  apropiación social del conocimiento (PASC)») no está confirmado en pantalla.
- «Naturaleza de la obra» (Obra o producto y Registro de acuerdo de licencia)
  muestra solo texto y un enlace; no se ve control para elegirla ni si es
  obligatoria. Puede que se derive de otro dato o que el control aparezca más
  adelante.
- No se sabe qué hace la casilla «Si el proyecto no se encuentra en el
  listado, haga clic aquí» en PASC (presumiblemente abre campos para escribir
  el proyecto a mano), ni el enlace «aquí» equivalente en Creación.
- En PASC no se anuncian secciones posteriores a «Guardar»; no hay captura del
  formulario ya guardado para confirmar si aparecen coautores, palabras clave o
  áreas.
- Registro de acuerdo de licencia no muestra soportes para adjuntar; no se sabe
  si aparecen tras guardar. Tampoco se ve si al guardar se despliegan
  coautores u otras secciones.
- En Talleres de creación «Rol» no lleva asterisco, mientras en Eventos
  artísticos sí; se documentó tal como aparece.
- La columna «Categoría» de los listados de Creación (empresas, obras,
  licencias) no tiene campo visible en el formulario: parece calculada por
  CvLAC.
- No hay captura del contenido de las ayudas (i) ni del límite de caracteres de
  «Descripción del evento» y «Medio de verificación».

### Formación, evaluación y otros

- Las listas desplegables están cerradas en todas las capturas: solo se ve la opción por defecto. Faltan las opciones completas de Nivel y Tipo de trabajo presentado (Jurado), Ámbito y «Par evaluador de» (Par evaluador), Participó en feria (Ondas), Participación de los Autores (Curso), Tipo Orientación y Valoración de la tesis (Trabajos dirigidos), unidad de tiempo (Estancia posdoctoral), Medio de divulgación, Idioma y País.
- Demás trabajos: entre las dos capturas del formulario no aparece el campo País (sí está en los demás formularios con Idioma y Medio de divulgación); no se sabe si falta en CvLAC o quedó fuera del desplazamiento. Tampoco aparecen Sitio web ni DOI.
- Demás trabajos: la ruta exacta del menú («Producción técnica › Demás trabajos») se deduce del texto del listado; la carpeta de capturas solo dice «Demás trabajos».
- Curso de corta duración: el DOI no muestra ejemplo de formato, a diferencia de Jurado y Comité.
- Áreas de actuación: no se ve qué ventana abre «Añadir» (se supone el buscador de áreas de conocimiento de CvLAC) ni si hay un máximo de áreas.
- Trabajos dirigidos: no se ve qué datos pide «Registrar personas» (presumiblemente los orientados).
- Par evaluador Minciencias: no se ve el formulario que aparece cuando ya hay áreas de actuación registradas.
- No hay capturas de las secciones que se despliegan tras guardar (coautores, palabras clave, áreas, sectores, reconocimientos, comunidades) para estos formularios.
- Ningún formulario de esta familia muestra campos para adjuntar soportes o certificados.
