# Requisitos y trazabilidad

**Última actualización:** 2026-12-22

## 1. Visión

Los investigadores de Unicamacho llevan su producción en correos, carpetas y
hojas de Excel, y la pasan a mano a CvLAC antes de cada convocatoria de
medición. Trayecta reúne esa producción en un solo lugar, señala qué le falta a
cada registro según lo que exige CvLAC, guarda los soportes y guía la copia
campo por campo. **No publica en CvLAC**: la carga oficial la hace la persona.

## 2. Actores

| Actor | Qué hace |
|---|---|
| Visitante | Lee la portada, crea su cuenta |
| Investigador | Registra, revisa, prepara y reporta su trayectoria |
| CvLAC (externo) | Recibe los datos que la persona copia a mano |
| Neon Auth (externo) | Gestiona cuentas, códigos y sesiones |
| Administrador | Publica en la portada, cuida grupos y semilleros, y hace seguimiento a quien comparte |
| GrupLAC (externo) | Fuente pública de los grupos |

```mermaid
flowchart LR
    V([Visitante])
    I([Investigador])
    subgraph Trayecta
        UC1(Ver portada)
        UC2(Crear cuenta y verificar correo)
        UC3(Ingresar y recuperar contraseña)
        UC4(Registrar producto o dato del perfil)
        UC5(Completar lo que falta)
        UC6(Subir y vincular soportes)
        UC7(Gestionar recordatorios)
        UC8(Importar desde Excel)
        UC9(Exportar a Excel)
        UC10(Ver mi trayectoria)
        UC11(Copiar a CvLAC y marcar reportado)
        UC12(Editar mi perfil)
    end
    V --> UC1
    V --> UC2
    I --> UC3
    I --> UC4
    I --> UC5
    I --> UC6
    I --> UC7
    I --> UC8
    I --> UC9
    I --> UC10
    I --> UC11
    I --> UC12
    UC11 -. copia manual .-> C([CvLAC])
```

## 3. Requisitos funcionales

| ID | Requisito | Historia |
|---|---|---|
| RF-01 | Crear cuenta con nombre, correo y contraseña de al menos 10 caracteres; verificar el correo con un código de 6 dígitos | HU-01 |
| RF-02 | Iniciar y cerrar sesión; recuperar la contraseña por código | HU-03 |
| RF-03 | Consultar y editar el perfil (título, área, institución, resumen) | HU-01 |
| RF-04 | Crear, editar y borrar registros de 75 tipos en 5 familias, con los campos que CvLAC exige para cada uno | HU-02, HU-04, HU-05, HU-06, HU-08 |
| RF-05 | Mostrar por registro qué falta y su estado: pendiente, preparado, reportado o actualizar | HU-10 |
| RF-06 | Llevar del faltante al campo exacto para completarlo | HU-10 |
| RF-07 | Subir PDF, PNG o JPEG de hasta 5 MB en un registro, verlos, descargarlos y borrarlos | HU-07 |
| RF-08 | Crear, editar, posponer, completar, reabrir y borrar recordatorios; cerrar solos los de soporte cuando llega el archivo | HU-09 |
| RF-09 | Importar una hoja `.xlsx` o `.csv`, reconociendo y dejando corregir las columnas | HU-11 |
| RF-10 | Exportar los registros a `.xlsx` y descargar una plantilla | HU-12 |
| RF-11 | Copiar a CvLAC campo por campo y marcar como reportado; deshacer si fue un error | HU-13 |
| RF-12 | Ver la trayectoria en línea de tiempo y en mapa por año | HU-14 |
| RF-13 | Mostrar una portada pública que explique Trayecta | HU-15 |
| RF-15 | Publicar en la portada fotos de eventos y artículos, solo con rol de administrador | HU-17 |
| RF-16 | Llenar formularios de CvLAC sin instalar nada, sin ver la contraseña y sin guardar por la persona | HU-18 |
| RF-17 | Preguntar en lenguaje común y recibir respuestas con los datos propios | HU-19 |
| RF-18 | Guiar a quien nunca ha usado CvLAC, con sus pantallas dibujadas | HU-10 |
| RF-14 | Ver los grupos y semilleros de Unicamacho, elegir el propio y ver qué puede vincular | HU-16 |
| RF-19 | Ver qué falta para el reconocimiento de MinCiencias como Junior, Asociado o Sénior | HU-20 |
| RF-20 | Compartir el avance con quien administra, y retirar el permiso cuando se quiera | HU-21 |
| RF-21 | Quien administra ve a quién le falta algo, entre quienes comparten, y les recuerda | HU-21 |
| RF-22 | Quien administra agrega, actualiza y retira grupos y semilleros | HU-16 |
| RF-24 | Un administrador nombra y quita a otros; el primero se pone desde la base | HU-21 |
| RF-23 | Pasar los recordatorios a Google Calendar, Outlook, Apple u otro | HU-09 |

## 4. Requisitos no funcionales

| ID | Categoría | Requisito | Cómo se verifica |
|---|---|---|---|
| RNF-01 | Privacidad | Cada dato es visible solo para su propietario | Pruebas de aislamiento con dos cuentas |
| RNF-02 | Seguridad | El propietario sale de la sesión del servidor, nunca del navegador | Revisión de código y pruebas |
| RNF-03 | Seguridad | Archivos validados por firma de bytes; descargas sin caché compartida | Pruebas de unidad y cabeceras |
| RNF-04 | Integridad | Sin DDL sobre `neon_auth`; migraciones revisadas y aprobadas | `db:check` y revisión del SQL |
| RNF-05 | Usabilidad | Funciona a 375 px sin desplazamiento horizontal | Recorrido en navegador móvil |
| RNF-06 | Accesibilidad | Navegable con teclado, foco visible, etiquetas en campos y botones | Recorrido con teclado |
| RNF-07 | Mantenibilidad | TypeScript estricto, módulos por funcionalidad, contratos documentados | `typecheck` en CI |
| RNF-08 | Portabilidad | Mismo código contra Neon y PostgreSQL local | Pruebas de integración en local |
| RNF-09 | Rendimiento | La importación procesa el archivo en el navegador y envía lotes de 200 filas | Prueba con la plantilla |
| RNF-10 | Datos de prueba | Solo datos ficticios en código, pruebas y documentación | Revisión de PR |

## 5. Trazabilidad

| Historia | Pantallas | Módulo | Pruebas | Estado |
|---|---|---|---|---|
| HU-01 Registro | `/crear-cuenta`, `/verificar-correo`, `/perfil` | `features/auth`, `features/perfil` | `auth-*.test.ts`, `perfil*.test.ts` | Hecha |
| HU-03 Acceso | `/acceso`, `/recuperar` | `features/auth`, `server/auth` | `auth-sesion.test.ts` | Hecha |
| HU-02 Producción investigativa | `/registros`, `/registros/nuevo` | `features/registros` | `registros-catalogo.test.ts`, `registros.test.ts` | Hecha |
| HU-04 a HU-08 Formación, proyectos, contribuciones, experiencia | `/registros`, `/guia` | `features/registros/catalogo.ts` | `registros-catalogo.test.ts` | Hecha por catálogo. HU-06: el proyecto asociado es texto libre, falta vincularlo a un registro propio |
| HU-10 Guía y checklist | `/inicio`, `/registros`, `/guia` | `catalogo.ts` (`faltantes`, `calcularEstado`) | `registros-catalogo.test.ts` | Hecha |
| HU-07 Evidencias | `/registros?vista=soportes`, detalle del registro | `features/evidencias`, `api/evidencias` | `registros.test.ts` | Hecha |
| HU-09 Recordatorios | `/inicio?agenda=1`, detalle del registro | `features/recordatorios` | `registros.test.ts` | Hecha |
| HU-11 Importar Excel | `/importar` | `features/excel`, `importarRegistros` | `excel.test.ts`, `registros.test.ts` | Hecha |
| HU-12 Exportar Excel | Botón en `/registros`, menú de cuenta | `features/excel/exportacion.ts` | `excel.test.ts` | Hecha |
| HU-13 Copiar a CvLAC | `/copiar` | `marcarReportado`, `deshacerReporte` | `registros.test.ts` | Hecha |
| HU-14 Mi trayectoria | `/registros?vista=linea` | Pantalla sobre `listarRegistros` | Recorrido manual | Hecha |
| HU-15 Portada | `/` | `src/app/_portada` | Recorrido manual | Hecha |
| HU-17 Publicaciones | `/portada`, `/` | `features/destacados`, `server/auth/rol` | `destacados.test.ts` | Hecha |
| HU-18 Asistente de CvLAC | `/copiar?modo=asistente` | `features/cvlac`, `extension`, `marcador` | `cvlac.test.ts`, `cvlac-simulado` | En prueba |
| HU-19 Preguntar | `Ctrl K` | `features/asistente` | `asistente.test.ts`, `destacados.test.ts` | Hecha |
| HU-16 Grupos y semilleros | `/`, `/perfil`, `/seguimiento` | `features/grupos` | `grupos.test.ts` (unidad e integración) | Hecha |
| HU-20 Reconocimiento | `/perfil` | `features/grupos/minciencias.ts` | `unidad/grupos.test.ts` | Hecha con los requisitos de 2024 |
| HU-21 Seguimiento | `/seguimiento`, `/perfil` | `features/seguimiento` | `seguimiento.test.ts` | Hecha |

«Hecha» significa implementada y verificada en local. Queda pendiente la
validación con sesión real en Neon, que depende de aplicar la migración
`0019` a `0022`.

## 6. Glosario

| Término | Significado |
|---|---|
| CvLAC | Currículo de investigadores de MinCiencias |
| GrupLAC | Registro de grupos de investigación de MinCiencias |
| Registro | Un producto o dato del perfil guardado en Trayecta (`CV-0007`) |
| Familia | Agrupación de tipos según la tipología de MinCiencias: nuevo conocimiento, desarrollo tecnológico, apropiación social, formación y perfil |
| Faltante | Campo que CvLAC exige y está vacío o mal escrito. El soporte se recomienda, no bloquea |
| Semillero | Espacio donde estudiantes y docentes empiezan a investigar |
| Soporte / evidencia | Archivo que respalda un registro |
| Reportado | La persona confirmó que ya lo cargó en CvLAC |
