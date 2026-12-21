# Asesor CvLAC

Aplicación para que investigadores en Colombia organicen su trayectoria y preparen la información que ingresarán manualmente en CvLAC.

**Estado del repositorio:** base web, infraestructura de datos, Entrega 1 con backend completo y pantallas de acceso, inicio, publicaciones y perfil. El plan describe el resto.

## Desarrollo local

Con Node.js 22 y npm:

```
npm install
cp .env.example .env.local   # completa DATABASE_URL
npm run dev                  # http://localhost:3000
```

La portada funciona sin credenciales. `npm run build` genera la aplicación para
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
| `npm test` | Pruebas. Las de integración se omiten sin `TEST_DATABASE_URL`; en CI corren contra PostgreSQL |
| `npm run db:generate` | Genera el SQL de migración |
| `npm run db:migrate` | Aplica migraciones pendientes |
| `npm run db:verify` | Comprobación de salud de la base de datos |
| `npm run db:auth-local` | Solo local: emula `neon_auth.user` |
| `npm run auth:verificar` | Verifica los flujos reales de identidad contra Neon |

## Documentación

| Documento | Contenido |
|---|---|
| [Estado del proyecto](docs/estado-del-proyecto.md) | Contexto completo: qué está hecho, decisiones, hallazgos y qué sigue |
| [Arquitectura](docs/arquitectura.md) | Stack, módulos, datos y recorrido de una publicación |
| [ADR-0002](docs/adr/0002-driver-postgresql-y-frontera-neon-auth.md) | Driver de PostgreSQL y frontera con el esquema `neon_auth` |
| [Contratos de identidad](docs/contratos-identidad.md) | Operaciones de acceso, validaciones y errores para Frontend |
| [Contrato de perfil](docs/contratos-perfil.md) | Perfil, enlaces académicos y líneas de investigación |
| [Contrato de publicaciones](docs/contratos-publicaciones.md) | Publicaciones, checklist y marca de reportado |
| [Seguridad](docs/seguridad.md) | Controles de aislamiento y la prueba de cada uno |
| [Referencia de CvLAC](docs/referencia-cvlac.md) | Campos que pide cada formulario real de CvLAC |
| [Pantallas de la Entrega 1](docs/pantallas-entrega1.md) | Rutas, operaciones que usa cada una y decisiones de interfaz |
| [Pantallas de la Entrega 2](docs/pantallas-entrega2.md) | Trayectoria (formación, experiencia, proyectos, idiomas) y aportes |
| [Pantallas de la Entrega 3](docs/pantallas-entrega3.md) | Evidencias, recordatorios y su panel en cada registro |
| [Contratos de la Entrega 2](docs/contratos-entrega2.md) | Formación, experiencia, proyectos, aportes e idiomas |
| [Contratos de la Entrega 3](docs/contratos-entrega3.md) | Recordatorios y evidencias |
| [Contratos de la Entrega 4](docs/contratos-entrega4.md) | Límite de escrituras, cupos por cuenta y datos personales del piloto |
| [Contratos de la Entrega 5](docs/contratos-entrega5.md) | Catálogo de productos de CvLAC y evento científico |
| [Bot de carga a CvLAC](docs/bot-cvlac.md) | Qué es `cvlac_bot`, por qué corre en el equipo de la persona y cómo se le pasa un evento |
| [Guía del piloto](docs/guia-piloto.md) | Sesiones con investigadores, tareas, cuestionario y cómo se decide |
| [Plan de trabajo](docs/plan-de-trabajo.md) | Responsabilidades, entregas y revisión cruzada |
| [Backlog](BACKLOG.md) | Historias y criterios de aceptación |
| [Operación](docs/operacion.md) | Entornos, Neon, despliegue y recuperación |
| [Guía para agentes](AGENTS.md) | Convenciones del repositorio |

Para consultar las notas en Obsidian, abre el repositorio como bóveda. Los enlaces relativos y diagramas Mermaid también se pueden leer en GitHub.
