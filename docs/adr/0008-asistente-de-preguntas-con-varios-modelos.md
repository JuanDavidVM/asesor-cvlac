# ADR-0008: Preguntas con reglas propias y, si se quiere, un modelo de lenguaje

**Fecha:** 2026-12-22 · **Estado:** aceptada

## Contexto

La maqueta tenía «Preguntar» (`Ctrl K`). Debe servir sin pagar ni configurar nada, y no depender de un solo proveedor.

## Decisión

1. Primero responden las reglas de `features/asistente/responder.ts` con los datos de la persona: qué falta, qué está listo, dónde va cada producto, fechas, conteos y recordatorios. Es inmediato y nada sale de Trayecta.
2. Lo que las reglas no entienden pasa al primer modelo disponible de `TRAYECTA_IA`: Claude, Gemini, OpenAI, Groq, Ollama u otro compatible. Si falla, sigue el próximo.
3. El modelo recibe códigos, títulos, tipos, años, estados, lo que falta y los recordatorios. **Nunca** nombre, correo ni archivos.
4. El modelo solo propone. Su respuesta se valida con un esquema: solo puede mencionar registros que existen y son de la persona, y elegir una pantalla de una lista fija.
5. Guardar un recordatorio lo hace la persona con un botón.

## Consecuencias

- La interfaz dice qué modelo respondió y avisa antes que puede usarlo.
- Hay un límite de 40 preguntas al modelo por hora y cuenta, en la memoria de cada servidor. Para un límite estricto habría que guardarlo en la base.
- Claude Opus exige que la cuenta permita retener datos 30 días. Con Ollama los datos no salen de la institución.
- Antes de activarlo en producción, la institución debe aprobar qué proveedor recibe esos datos.
