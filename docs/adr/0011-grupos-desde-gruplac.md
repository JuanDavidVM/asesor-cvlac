# ADR-0011: Grupos y semilleros alimentados desde fuentes públicas

- **Estado:** Aceptada
- **Fecha:** 2026-12-22

## Contexto

La portada mostraba diez grupos escritos en el código. Había que dar sus detalles,
mantenerlos al día y decir qué conviene reforzar.

## Decisión

1. **GrupLAC es la fuente** de categoría, año, área, líneas, integrantes activos y producción. `features/grupos/gruplac.ts` lee su página pública.
2. **La base manda y el código es el punto de partida.** `lista.ts`, `datos.generado.json` y `semilleros.ts` traen los iniciales; las tablas `grupo` y `semillero` guardan lo actualizado, agregado o retirado.
3. **Se alimenta de tres formas:** cada lunes (`.github/workflows/grupos.yml`), con «Actualizar ahora», y agregando un grupo por su enlace.
4. Si GrupLAC falla o cambia su página, la lectura **falla** y se conservan los datos anteriores.
5. **No se guardan nombres ni correos** de integrantes. La ficha enlaza a la página oficial.
6. Los semilleros se asignan a un grupo solo si se pudo comprobar (folleto, línea o liderazgo). Los demás quedan sin grupo hasta que alguien los asigne.

## Qué se sugiere, y con qué fuente

La primera versión comparaba a cada persona con «lo usual» en Unicamacho. Se descartó:
era un cálculo nuestro y parecía una exigencia. Ahora hay dos cosas separadas.

**1. Requisitos oficiales** (`features/grupos/minciencias.ts`), del
[Anexo 1 de la Convocatoria de MinCiencias 2024](https://minciencias.gov.co/sites/default/files/upload/convocatoria/m601pr04g01_modelo_medicion_grupos_investigacion_tecnologica_o_innovacion_y_reconocimiento_investigadores_-_2024_1.pdf):

| Qué | Páginas |
|---|---|
| Investigador Sénior, Asociado y Junior | 45 a 47 |
| Grupo reconocido | 41 |
| Categorías A1, A, B y C | 129 y 130 |
| Pesos del Indicador de Grupo | 127 |

Solo cuenta lo que ya está en CvLAC. Lo que no se puede comprobar (tipo A o TOP, cuartiles,
vinculación) sale como «Revísalo»: nunca se adivina.

**2. Comparación entre grupos** (`estadistica.ts`), cálculo propio y rotulado así: productos de
cinco años por integrante activo, frente a la mediana de los otros grupos. Se avisa por
debajo del 75 % y con al menos 2 de diferencia. No se comparan grupos de menos de tres años.

| Quién mira | Qué ve |
|---|---|
| Cualquiera, en la portada | Lo que cada grupo ha producido, sin juicio |
| Cada persona, en su perfil | Su camino a Junior, Asociado o Sénior |
| Quien administra | El camino de quien comparte, los requisitos de cada grupo y la comparación |

## Consecuencias

- Con cada convocatoria nueva hay que releer el anexo y ajustar `minciencias.ts` y sus pruebas.
- Si GrupLAC cambia su página, se ajusta `interpretar()` y su prueba.
- El servidor de GrupLAC es lento: se lee de a dos y con reintento.
- La página de semilleros de Unicamacho no se lee sola: agrupa por facultad y no dice el grupo.
