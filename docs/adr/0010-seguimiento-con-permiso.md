# ADR-0010: Seguimiento de los grupos, con permiso de cada persona

- **Estado:** Aceptada. Pendiente de revisión legal del texto de `/privacidad`
- **Fecha:** 2026-12-22

## Contexto

Quien administra necesita saber a quién le falta algo y recordárselo. Hasta ahora
nadie veía nada de otra cuenta, y la política lo prometía: «solo tú ves tu información».

## Decisión

1. Es un **permiso que activa cada persona** en su perfil («Compartir mi avance»). Nace apagado, guarda su fecha (`investigador.comparte_avance_en`) y se retira en un toque. Quitar el grupo también lo retira.
2. Quien administra ve nombre, grupo, conteos por tipo y estado, títulos, **nombres** de los datos que faltan y qué falta para el siguiente reconocimiento de MinCiencias. No ve correo, resumen, archivos ni contenido, y no puede abrir el perfil.
3. De quien no comparte solo se cuenta cuántos son.
4. Recordar deja un recordatorio normal en la agenda de la persona, con aviso por correo del envío diario. Máximo uno cada 3 días por persona.
5. Todo el acceso a otras cuentas vive en `features/seguimiento/casos-de-uso.ts`, y cada consulta filtra por el permiso.

## Alternativas

| Opción | Por qué no |
|---|---|
| Que el administrador vea a todos | Rompe lo autorizado al crear la cuenta (Ley 1581) |
| Ver solo totales por grupo | No permite recordarle a nadie |

## Consecuencias

- `/privacidad` describe la excepción. No se subió `VERSION_POLITICA`: compartir es opcional y se autoriza aparte. Lo debe confirmar quien revise el texto.
- La persona recibe el mensaje firmado como «quien administra Trayecta», sin nombre.
