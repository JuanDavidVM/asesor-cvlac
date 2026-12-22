# Pantallas de la Entrega 1

> Histórico: estas pantallas se reemplazaron el 2026-12-22 ([ADR-0009](adr/0009-un-solo-modelo-de-datos.md)).

Pantallas reales sobre el backend de `main`. El aspecto sigue la maqueta
aprobada (propuesta B, «Trayecta»), tomada de la rama `feature/trayecta`, que es
referencia visual: su modelo de datos no se usa.

## Rutas

| Ruta | Para qué | Operaciones |
|---|---|---|
| `/` | Presenta Trayecta; con sesión lleva a `/inicio` | `sesionOpcionalEnRuta` |
| `/acceso` | Iniciar sesión | `iniciarSesion` |
| `/crear-cuenta` | Registro | `registrar` |
| `/verificar-correo` | Código de verificación | `verificarCorreo`, `reenviarCodigoVerificacion` |
| `/recuperar` | Pedir código y elegir contraseña nueva | `solicitarRestablecimiento`, `restablecerContrasena` |
| `/inicio` | Resumen del checklist, lo que falta para CvLAC y lo que conviene completar del perfil | `listarPublicaciones`, `consultarPerfil`, `listarLineas` |
| `/publicaciones` | Lista con búsqueda y filtro por estado; marcar como reportada, editar y borrar | `listarPublicaciones`, `marcarPublicacionReportada`, `borrarPublicacion` |
| `/publicaciones/nueva` | Elegir tipo y llenar sus campos, con el checklist en vivo | `crearPublicacion`, `listarPalabrasClave` |
| `/publicaciones/[id]` | Editar; reemplaza el contenido completo | `consultarPublicacion`, `actualizarPublicacion` |
| `/perfil` | Datos generales, enlaces académicos y líneas de investigación | `consultarPerfil`, `actualizarPerfil`, `*Linea` |
| `/panel` | Ruta anterior; redirige a `/inicio` | — |

Todas las rutas privadas viven en `src/app/(privado)/`, detrás de
`exigirSesionEnRuta()`, y cada operación vuelve a comprobar la sesión.

## Decisiones

- **Los campos del formulario salen de `publicaciones/campos.ts`**, en el orden
  de CvLAC. El asterisco marca lo que Trayecta exige para guardar; «lo pide
  CvLAC» marca lo que el checklist considera obligatorio, sin impedir guardar.
- **El checklist se calcula en vivo** en el navegador con
  `features/publicaciones/checklist.ts`, el mismo módulo que usa el servidor.
- **Las listas** (coautores, palabras clave, áreas, reconocimientos,
  disciplinas) se escriben una por línea. Las palabras clave ya usadas se
  sugieren con un clic.
- **Correo:** las pantallas dicen «Correo», no «Correo institucional»: el
  backend acepta cualquier correo.
- **Código de verificación:** el campo admite hasta 14 caracteres (dígitos,
  espacios y guiones), porque el contrato acepta de 4 a 10 dígitos.

## Móvil

Revisado a 375 px el 2026-12-11 con sesión real: Inicio, Publicaciones, el
formulario y Mi perfil caben sin desplazamiento horizontal (RNF-05). En una sola
columna el checklist del formulario va **antes** de los campos, para que se vea
mientras se escribe; en pantalla ancha acompaña al formulario al bajar.

Las pantallas públicas no se pudieron ver en móvil con la sesión abierta; sus
estilos pasan a una columna por debajo de 900 px (`acceso.css`).

## Fuera de esta entrega

La portada completa de la maqueta, Guía, Copiar a CvLAC, Mi trayectoria (la
línea de tiempo de la maqueta),
Evidencias, Recordatorios e Importar desde Excel llegan con sus entregas. La
cabecera solo enlaza Inicio, Publicaciones y Mi perfil.
