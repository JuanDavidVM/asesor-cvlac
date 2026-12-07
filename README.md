# Asesor CvLAC

Aplicación para que investigadores en Colombia organicen su trayectoria y preparen la información que ingresarán manualmente en CvLAC.

**Estado del repositorio:** aplicación Trayecta completa en local: portada pública, cuenta y acceso, perfil, registros con checklist por tipo, evidencias, recordatorios, importación y exportación de Excel, línea de tiempo y copia guiada a CvLAC. Falta aplicar en Neon la migración `0001_trayectoria` (requiere aprobación) y la vista del grupo GrupLAC. Detalle en [Estado del proyecto](docs/estado-del-proyecto.md).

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
| `npm run auth:verificar` | Verifica los flujos reales de identidad contra Neon |

## Documentación

| Documento | Contenido |
|---|---|
| [Estado del proyecto](docs/estado-del-proyecto.md) | Contexto completo: qué está hecho, decisiones, hallazgos y qué sigue |
| [Requisitos y trazabilidad](docs/requisitos.md) | Visión, actores, casos de uso, requisitos funcionales y no funcionales, matriz historia → pantalla → módulo → prueba |
| [Proceso de desarrollo](docs/proceso-de-desarrollo.md) | Metodología, ciclo de vida de un cambio, ramas, PR, CI, migraciones y despliegue |
| [Arquitectura](docs/arquitectura.md) | Capas, estructura, modelo de datos, estados del registro, flujos y seguridad |
| [Pantallas y navegación](docs/pantallas-y-navegacion.md) | Mapa de navegación, pantallas y reglas de diseño |
| [Contratos de identidad](docs/contratos-identidad.md) | Acceso: operaciones, validaciones y errores |
| [Contrato de perfil](docs/contratos-perfil.md) | Consultar y actualizar el perfil |
| [Contratos de la trayectoria](docs/contratos-trayectoria.md) | Registros, evidencias, recordatorios y Excel |
| [Pruebas](docs/pruebas.md) | Niveles, archivos, aislamiento y cómo correrlas |
| [Operación](docs/operacion.md) | Entornos, Neon, migraciones y recuperación |
| [Plan de trabajo](docs/plan-de-trabajo.md) | Responsabilidades, entregas y revisión cruzada |
| [Backlog](BACKLOG.md) | Historias, criterios de aceptación y estado |
| [Guía para agentes](AGENTS.md) | Convenciones del repositorio |

### Decisiones (ADR)

| ADR | Decisión |
|---|---|
| [0001](docs/adr/0001-trunk-based-development.md) | Trunk-Based Development |
| [0002](docs/adr/0002-driver-postgresql-y-frontera-neon-auth.md) | Driver `pg` y frontera con `neon_auth` |
| [0003](docs/adr/0003-evidencias-en-postgresql.md) | Evidencias guardadas en PostgreSQL |
| [0004](docs/adr/0004-excel-sin-dependencias.md) | Excel leído en el navegador y sin dependencias |
| [0005](docs/adr/0005-catalogo-de-tipos-y-estado-calculado.md) | Catálogo de tipos y estado calculado |

Para consultar las notas en Obsidian, abre el repositorio como bóveda. Los enlaces relativos y diagramas Mermaid también se pueden leer en GitHub.
