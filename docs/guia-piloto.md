# Guía del piloto (Entrega 4)

El piloto responde a la pregunta del [plan de trabajo](plan-de-trabajo.md):
**¿el flujo ahorra trabajo antes de ampliar el alcance?** Según el
[backlog](../BACKLOG.md), el producto vale si una persona identifica qué le falta
y prepara una publicación para registrarla en CvLAC. La carga en CvLAC la
confirma siempre la persona: copia los datos o los llena el bot, y ella guarda.

## Qué queremos saber

| Pregunta | Cómo se responde |
|---|---|
| P1. ¿La persona entiende sola qué le falta a un producto para CvLAC? | Tarea 3: deja la publicación en «Listo» sin ayuda |
| P2. ¿Preparar en Trayecta y después cargar en CvLAC le ahorra tiempo o vueltas? | Tarea 6 frente a su experiencia previa, y cuántas veces se detuvo a buscar un dato |
| P3. ¿Lo volvería a usar para su próxima carga? | Cuestionario final |
| P4. ¿Algo falla, confunde o se pierde? | Registro de fallos y observaciones |

## Participantes

- **De 5 a 8 investigadores** de la universidad con CvLAC activo. Mezclar
  quienes cargan a menudo y quienes casi nunca lo hacen, y al menos uno que use
  sobre todo el celular.
- Cada uno trae **una publicación o producto reciente que aún no haya cargado**
  en CvLAC y, si quiere, el PDF que la respalda.
- Se identifica a cada participante con un código (P1, P2…). Los nombres solo
  quedan en la hoja de citas, que se borra al cerrar el informe.

## Antes de empezar

A cada participante se le puede dar el [manual de uso](manual-de-uso.md).

Técnico (Backend):

- [ ] Producción responde y el último [respaldo diario](operacion.md#respaldos-y-recuperación) está en verde.
- [ ] `/privacidad` muestra responsable y contacto, y alguien de la universidad
      revisó su texto ([seguridad.md](seguridad.md#pendiente-antes-del-piloto)).
- [ ] El correo de verificación llega a la bandeja de entrada en una cuenta de
      prueba recién creada, y después se borra esa cuenta.
- [ ] Hay espacio en el plan gratuito: 300 correos al día en Brevo, 5 GB de
      archivos en Neon.

De la interfaz (Frontend):

- [ ] Revisión de teclado y de móvil a 375 px hecha y sus fallos corregidos.
- [ ] Recorrido de dos cuentas en producción: una no ve ni cambia lo de la otra.

## Cómo es cada sesión

- **45 a 60 minutos**, presencial o por videollamada con pantalla compartida,
  en el equipo del participante y con su propio correo.
- **Dos personas del equipo:** una conduce (lee las tareas y no ayuda salvo que
  el participante lo pida) y otra cronometra y toma notas en la plantilla.
- **No se graba la pantalla.** CvLAC muestra datos de identificación y datos
  sensibles. Las notas se escriben sin nombres ni datos personales.
- Nadie del equipo pide ni toca las contraseñas de CvLAC o de Trayecta del
  participante.

### Guion de apertura (2 minutos)

1. Qué es Trayecta: una ayuda para preparar la producción y llevarla a CvLAC.
   No pide la clave de CvLAC ni guarda nada allá por su cuenta.
2. Se prueba la herramienta, no a la persona. Pedir que piense en voz alta.
3. **Consentimiento del estudio:** se tomarán tiempos y notas sin su nombre; la
   cuenta y los datos que cree son suyos, y puede borrarlos al final desde «Mi
   cuenta y datos». Pedir un sí explícito y anotarlo.

### Tareas

Cronometrar cada una desde que se lee hasta que la persona dice que terminó.
Anotar el resultado: **sola**, **con ayuda** (y qué se le dijo) o **no la
completó**.

| # | Tarea (se lee tal cual) | Se completa cuando |
|---|---|---|
| T1 | «Crea tu cuenta con tu correo institucional.» | Entra a Inicio tras verificar el código y autorizar los datos |
| T2 | «Completa los datos generales de tu perfil que conozcas.» | Guarda el perfil al menos una vez |
| T3 | «Registra la publicación que trajiste y déjala lista para CvLAC.» | Queda en «Listo», o la persona explica qué dato no tiene |
| T4 | «Adjunta el documento que la respalda.» (si lo trajo) | La evidencia aparece en la publicación |
| T5 | «Crea un recordatorio para cargarla en CvLAC esta semana.» | El recordatorio aparece en Inicio |
| T6 | «Ahora cárgala en CvLAC, usando lo que preparaste.» (opcional, con su sesión de CvLAC) | Guarda el producto en CvLAC y lo marca como reportado en Trayecta |
| T7 | «Mirando Inicio, ¿qué te falta por completar?» | Lo dice sin abrir otras pantallas |

En T3 y T6 anotar además:

- **Vueltas:** cuántas veces se detuvo a buscar un dato fuera de la pantalla
  (correo, PDF, sitio de la revista).
- **Datos que el checklist le hizo notar** y que no habría llenado.
- En T6, lo que tuvo que escribir en CvLAC que **no** estaba en Trayecta. Eso
  indica qué falta en la referencia de formularios
  ([referencia-cvlac.md](referencia-cvlac.md)).

### Cuestionario final (5 minutos)

Escala de 1 (muy en desacuerdo) a 5 (muy de acuerdo), adaptada del System
Usability Scale (Brooke, 1996):

1. Creo que usaría Trayecta con frecuencia antes de cargar en CvLAC.
2. Me pareció más complicada de lo necesario.
3. Me pareció fácil de usar.
4. Necesitaría ayuda de alguien para poder usarla.
5. Las partes de la herramienta encajan bien entre sí.
6. Encontré cosas que no cuadraban.
7. Creo que la mayoría aprendería a usarla rápido.
8. Me resultó engorrosa.
9. Me sentí con confianza al usarla.
10. Tuve que aprender muchas cosas antes de poder usarla.

Para calcular el puntaje SUS: en las preguntas impares, restar 1 a la
respuesta; en las pares, restar la respuesta a 5. Sumar todo y multiplicar
por 2,5 (escala de 0 a 100).

Abiertas:

- Comparado con cargar directo en CvLAC, ¿esto te ahorró trabajo? ¿Cuánto tardas
  normalmente en cargar un producto así?
- ¿Qué fue lo más confuso?
- ¿Qué te haría volver a usarla en tu próxima carga?

### Cierre

Preguntar si quiere conservar la cuenta. Si no, mostrarle «Mi cuenta y datos» →
«Borrar mi cuenta» para que lo haga la propia persona.

## Plantilla de notas por sesión

```
Participante: P_   Fecha:          Modo: presencial / remoto   Dispositivo:
Consentimiento del estudio: sí / no
Frecuencia con que carga en CvLAC: a menudo / a veces / casi nunca

Tarea | Tiempo | Resultado (sola / con ayuda / no) | Vueltas | Notas
T1    |        |                                   |         |
T2    |        |                                   |         |
T3    |        |                                   |         |
T4    |        |                                   |         |
T5    |        |                                   |         |
T6    |        |                                   |         |
T7    |        |                                   |         |

Datos que el checklist le hizo notar:
Datos que escribió en CvLAC y no estaban en Trayecta:
SUS (1-10):            Puntaje:
Respuestas abiertas:
Fallos (códigos F_):
```

## Registro de fallos

Un fallo por fila, con código F1, F2…. El repositorio es público: en un issue
de GitHub nunca van nombres, correos, títulos de publicaciones ni capturas con
datos reales.

| Campo | Contenido |
|---|---|
| Código y participante | F3, P2 |
| Pantalla y dispositivo | `/registros/nuevo`, celular |
| Pasos | Lo mínimo para repetirlo, con datos ficticios |
| Esperado y obtenido | |
| Gravedad | **Bloquea** (no pudo seguir o perdió datos), **molesta** (siguió con ayuda o rodeo) o **cosmético** |
| Responsable | Frontend o Backend |

Un fallo que **bloquea**, que muestre datos de otra cuenta o que pierda datos
detiene el piloto hasta corregirlo.

## Cómo se decide

Tras la última sesión, el equipo llena una tabla con los tiempos, resultados y
puntajes. **Se amplía el alcance** si se cumple todo esto:

- Al menos el 70 % deja la publicación en «Listo» sin ayuda (P1).
- La mitad o más dice que le ahorró trabajo, y en T6 hubo menos vueltas que las
  que la persona describe cuando carga directo (P2).
- El puntaje SUS medio es de 68 o más, la media habitual (P3).
- Ningún fallo de aislamiento ni de pérdida de datos (P4).

Si alguno no se cumple, la siguiente entrega corrige lo que lo explique antes de
sumar funciones. Lo que en T6 se escribió en CvLAC sin estar en Trayecta va a la
lista de campos por añadir.

## Después del piloto

- Informe breve en `docs/`, con la tabla agregada por código y sin datos
  personales. Borrar las notas sueltas y la hoja de citas.
- Borrar las cuentas de prueba del equipo. Las de los participantes son suyas:
  solo se borran si lo piden.
- Actualizar [estado-del-proyecto.md](estado-del-proyecto.md) con la decisión.
