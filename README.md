# Asesor CvLAC

Aplicación para que investigadores en Colombia organicen su trayectoria y preparen la información que ingresarán manualmente en CvLAC.

**Estado del repositorio:** aplicación Trayecta sobre el backend completo: portada, cuenta y autorización de datos, perfil, 75 tipos de registro con checklist, soportes, recordatorios con aviso por correo, Excel y ayuda para llevarlo a CvLAC. Falta aplicar en Neon las migraciones `0019` a `0022`, que solo añaden (requieren aprobación). Detalle en [Estado del proyecto](docs/estado-del-proyecto.md).

## Desarrollo local

Con Node.js 22 y npm:

```
npm install
cp .env.example .env.local   # completa DATABASE_URL
npm run dev                  # http://localhost:3000
```

La portada pública funciona sin credenciales. Las pantallas privadas necesitan
una sesión de Neon Auth. `npm run build` genera la aplicación para
producción.

### Base de datos

`DATABASE_URL` admite una rama de Neon o un PostgreSQL local. Para trabajar en
local sin credenciales de Neon:

```
createdb asesor_cvlac_dev
createdb asesor_cvlac_test
npm run db:auth-local            # emula neon_auth.user
npm run db:auth-local -- --test
npm run db:migrate
npm run db:verify                # conexión, permisos y migraciones aplicadas
```

Las operaciones de identidad requieren una rama de Neon con Managed Better Auth
habilitado. El detalle de entornos y el procedimiento de migración están en
[Operación](docs/operacion.md).

### Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run typecheck` | Comprobación de tipos |
| `npm test` | Pruebas. Las de integración se omiten sin `TEST_DATABASE_URL` |
| `npm run db:generate` | Genera el SQL de migración |
| `npm run db:migrate` | Aplica migraciones pendientes |
| `npm run db:check` | Revisa que las migraciones sean consistentes |
| `npm run db:verify` | Comprobación de salud de la base de datos |
| `npm run db:auth-local` | Solo local: emula `neon_auth.user` |
| `npm run produccion:revisar` | Antes de publicar: variables, base y lo publicado. Solo lee |
| `npm run manual` | Rehace el PDF del manual. Con `-- capturas`, también las pantallas |
| `npm run grupos:actualizar` | Vuelve a leer los grupos en GrupLAC. Corre solo cada lunes |
| `npm run auth:verificar` | Verifica los flujos reales de identidad contra Neon |

## Documentación

| Documento | Contenido |
|---|---|
| [Manual de uso](docs/manual-de-uso.md) | Para investigadores y administradores, con capturas. [En PDF](public/manual-de-uso.pdf) |
| [Estado del proyecto](docs/estado-del-proyecto.md) | Contexto completo: qué está hecho, decisiones, hallazgos y qué sigue |
| [Requisitos y trazabilidad](docs/requisitos.md) | Visión, actores, casos de uso, requisitos funcionales y no funcionales, matriz historia → pantalla → módulo → prueba |
| [Proceso de desarrollo](docs/proceso-de-desarrollo.md) | Metodología, ciclo de vida de un cambio, ramas, PR, CI, migraciones y despliegue |
| [Arquitectura](docs/arquitectura.md) | Capas, estructura, modelo de datos, estados del registro, flujos y seguridad |
| [Pantallas y navegación](docs/pantallas-y-navegacion.md) | Mapa de navegación, pantallas y reglas de diseño |
| [Contratos de identidad](docs/contratos-identidad.md) | Acceso: operaciones, validaciones y errores |
| [Contrato de perfil](docs/contratos-perfil.md) | Consultar y actualizar el perfil |
| [Contratos de la trayectoria](docs/contratos-trayectoria.md) | Registros, evidencias, recordatorios y Excel |
| Contratos por categoría | [Publicaciones](docs/contratos-publicaciones.md), [formación, experiencia, proyectos e idiomas](docs/contratos-entrega2.md), [soportes y recordatorios](docs/contratos-entrega3.md), [cuenta y límites](docs/contratos-entrega4.md) y [productos](docs/contratos-entrega5.md) |
| [Contratos de grupos y seguimiento](docs/contratos-grupos.md) | Grupos, semilleros, permiso para compartir y recordatorios del administrador |
| [Referencia de CvLAC](docs/referencia-cvlac.md) | Los formularios reales, campo por campo |
| [Seguridad](docs/seguridad.md) | Revisión de aislamiento, límites y datos personales |
| [Guía del piloto](docs/guia-piloto.md) | Cómo probarlo con investigadores |
| [Llevar a CvLAC](docs/asistente-cvlac.md) | Copiar, botón y extensión: reglas, uso y mantenimiento |
| [Fuentes de la guía de CvLAC](docs/guia-cvlac.md) | De dónde sale cada dato de la guía visual |
| [Pruebas](docs/pruebas.md) | Niveles, archivos, aislamiento y cómo correrlas |
| [Publicar](docs/publicar.md) | Pasar a producción y poner al primer administrador |
| [Tienda de Chrome](docs/tienda-chrome.md) | Subir la extensión, con los textos para pegar |
| [Operación](docs/operacion.md) | Entornos, Neon, migraciones y recuperación |
| [Plan de trabajo](docs/plan-de-trabajo.md) | Responsabilidades, entregas y revisión cruzada |
| [Backlog](BACKLOG.md) | Historias, criterios de aceptación y estado |
| [Guía para agentes](AGENTS.md) | Convenciones del repositorio |

### Decisiones (ADR)

| ADR | Decisión |
|---|---|
| [0001](docs/adr/0001-trunk-based-development.md) | Trunk-Based Development |
| [0002](docs/adr/0002-driver-postgresql-y-frontera-neon-auth.md) | Driver `pg` y frontera con `neon_auth` |
| [0003](docs/adr/0003-evidencias-en-postgresql.md) | Evidencias en PostgreSQL (reemplazada por la 0009) |
| [0004](docs/adr/0004-excel-sin-dependencias.md) | Excel leído en el navegador y sin dependencias |
| [0005](docs/adr/0005-catalogo-de-tipos-y-estado-calculado.md) | Catálogo de tipos y estado calculado |
| [0006](docs/adr/0006-publicaciones-y-rol-de-administrador.md) | Publicaciones de la portada y rol de administrador |
| [0007](docs/adr/0007-asistente-de-cvlac-en-un-marcador.md) | El asistente de CvLAC vive en un marcador |
| [0008](docs/adr/0008-asistente-de-preguntas-con-varios-modelos.md) | Preguntas con reglas propias y modelos opcionales |
| [0009](docs/adr/0009-un-solo-modelo-de-datos.md) | Un solo modelo de datos, el del servidor |
| [0010](docs/adr/0010-seguimiento-con-permiso.md) | Seguimiento de los grupos, con permiso de cada persona |
| [0011](docs/adr/0011-grupos-desde-gruplac.md) | Grupos y semilleros desde fuentes públicas; requisitos de MinCiencias |

Para consultar las notas en Obsidian, abre el repositorio como bóveda. Los enlaces relativos y diagramas Mermaid también se pueden leer en GitHub.
