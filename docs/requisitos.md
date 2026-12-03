# Requisitos y trazabilidad

**Última actualización:** 2026-12-02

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
| Líder de grupo, Decanatura | *Propuestos, fuera del alcance actual* |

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
| RF-04 | Crear, editar y borrar registros de 26 tipos en 5 familias, con los campos que CvLAC exige para cada uno | HU-02, HU-04, HU-05, HU-06, HU-08 |
| RF-05 | Mostrar por registro qué falta y su estado: pendiente, preparado, reportado o actualizar | HU-10 |
| RF-06 | Llevar del faltante al campo exacto para completarlo | HU-10 |
| RF-07 | Subir PDF, PNG o JPEG de hasta 4 MB, vincularlos a un registro, verlos, descargarlos y borrarlos | HU-07 |
| RF-08 | Crear, posponer, completar, reabrir y borrar recordatorios; cerrar solos los de soporte cuando llega el archivo | HU-09 |
| RF-09 | Importar una hoja `.xlsx` o `.csv`, reconociendo y dejando corregir las columnas | HU-11 |
| RF-10 | Exportar los registros a `.xlsx` y descargar una plantilla | HU-12 |
| RF-11 | Copiar a CvLAC campo por campo y marcar como reportado; deshacer si fue un error | HU-13 |
| RF-12 | Ver la trayectoria en línea de tiempo y en mapa por año | HU-14 |
| RF-13 | Mostrar una portada pública que explique Trayecta | HU-15 |
| RF-14 | Ver la producción del grupo GrupLAC | HU-16 (*pendiente*) |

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
| HU-02 Producción investigativa | `/registros`, `/registros/nuevo` | `features/registros` | `registros-catalogo.test.ts`, `trayectoria.test.ts` | Hecha |
| HU-04 a HU-08 Formación, proyectos, contribuciones, experiencia | `/registros`, `/guia` | `features/registros/catalogo.ts` | `registros-catalogo.test.ts` | Hecha por catálogo. HU-06: el proyecto asociado es texto libre, falta vincularlo a un registro propio |
| HU-10 Guía y checklist | `/inicio`, `/registros`, `/guia` | `catalogo.ts` (`faltantes`, `calcularEstado`) | `registros-catalogo.test.ts` | Hecha |
| HU-07 Evidencias | `/evidencias`, panel del registro | `features/evidencias`, `api/evidencias` | `trayectoria.test.ts` | Hecha |
| HU-09 Recordatorios | `/recordatorios`, panel del registro | `features/recordatorios` | `trayectoria.test.ts` | Hecha |
| HU-11 Importar Excel | `/importar` | `features/excel`, `importarRegistros` | `excel.test.ts`, `trayectoria.test.ts` | Hecha |
| HU-12 Exportar Excel | Botón en `/registros`, menú de cuenta | `features/excel/exportacion.ts` | `excel.test.ts` | Hecha |
| HU-13 Copiar a CvLAC | `/copiar` | `marcarReportado`, `deshacerReporte` | `trayectoria.test.ts` | Hecha |
| HU-14 Mi trayectoria | `/trayectoria` | Pantalla sobre `listarRegistros` | Recorrido manual | Hecha |
| HU-15 Portada | `/` | `src/app/_portada` | Recorrido manual | Hecha |
| HU-16 Grupo GrupLAC | — | Requiere tabla y migración nuevas | — | Pendiente |

«Hecha» significa implementada y verificada en local. Queda pendiente la
validación con sesión real en Neon, que depende de aplicar la migración
`0001_trayectoria`.

## 6. Glosario

| Término | Significado |
|---|---|
| CvLAC | Currículo de investigadores de MinCiencias |
| GrupLAC | Registro de grupos de investigación de MinCiencias |
| Registro | Un producto o dato del perfil guardado en Trayecta (`CV-0007`) |
| Familia | Agrupación de tipos según la tipología de MinCiencias: nuevo conocimiento, desarrollo tecnológico, apropiación social, formación y perfil |
| Faltante | Campo requerido vacío, con formato inválido, o soporte ausente |
| Soporte / evidencia | Archivo que respalda un registro |
| Reportado | La persona confirmó que ya lo cargó en CvLAC |
