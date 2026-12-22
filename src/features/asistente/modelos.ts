import "@/server/solo-servidor";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

/**
 * Modelos de lenguaje que pueden responder lo que Trayecta no entiende sola.
 *
 * `TRAYECTA_IA` lista, en orden, cuáles usar: `claude,gemini`. Si el primero
 * falla se prueba el siguiente; si no hay ninguno, Trayecta sigue respondiendo
 * con sus propias reglas. Las claves viven solo en el servidor.
 */
export const esquemaSalida = z.object({
  respuesta: z.string(),
  /** Códigos `CV-0007` de los registros que menciona. */
  registros: z.array(z.string()),
  destino: z.enum(["ninguno", "completar", "cvlac", "soportes", "agenda", "agregar", "importar", "guia_cvlac", "perfil"]),
});
export type Salida = z.infer<typeof esquemaSalida>;

export interface Turno {
  pregunta: string;
  respuesta: string;
}
export interface Consulta {
  instrucciones: string;
  datos: string;
  turnos: Turno[];
  pregunta: string;
}
export interface Modelo {
  nombre: string;
  responder: (c: Consulta) => Promise<Salida>;
}

const TIEMPO = 25_000;

type Entorno = Record<string, string | undefined>;

function claude(e: Entorno): Modelo | null {
  if (!e.ANTHROPIC_API_KEY) return null;
  const cliente = new Anthropic({ apiKey: e.ANTHROPIC_API_KEY, timeout: TIEMPO, maxRetries: 1 });
  return {
    nombre: "Claude",
    async responder(c) {
      const r = await cliente.beta.messages.parse({
        model: "claude-opus-5-6",
        max_tokens: 4000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: betaZodOutputFormat(esquemaSalida) },
        system: c.instrucciones,
        messages: [
          { role: "user", content: c.datos },
          ...c.turnos.flatMap((t): Anthropic.Beta.BetaMessageParam[] => [
            { role: "user", content: t.pregunta },
            { role: "assistant", content: t.respuesta },
          ]),
          { role: "user", content: c.pregunta },
        ],
      });
      if (r.stop_reason !== "end_turn" || !r.parsed_output) throw new Error(`sin respuesta: ${r.stop_reason}`);
      return r.parsed_output;
    },
  };
}

/** OpenAI, Gemini, Groq, Ollama y otros hablan el mismo formato de chat. */
function compatible(nombre: string, base: string, clave: string | undefined, modelo: string | undefined, sinClave = false): Modelo | null {
  if (!modelo || (!clave && !sinClave)) return null;
  return {
    nombre,
    async responder(c) {
      const r = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        signal: AbortSignal.timeout(TIEMPO),
        headers: { "Content-Type": "application/json", ...(clave ? { Authorization: `Bearer ${clave}` } : {}) },
        body: JSON.stringify({
          model: modelo,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: `${c.instrucciones}\n\nResponde solo con un objeto JSON que cumpla este esquema:\n${JSON.stringify(z.toJSONSchema(esquemaSalida))}` },
            { role: "user", content: c.datos },
            ...c.turnos.flatMap((t) => [
              { role: "user", content: t.pregunta },
              { role: "assistant", content: JSON.stringify({ respuesta: t.respuesta, registros: [], destino: "ninguno" }) },
            ]),
            { role: "user", content: c.pregunta },
          ],
        }),
      });
      // El cuerpo del error puede repetir datos: solo se anota el código.
      if (!r.ok) throw new Error(`respondió ${r.status}`);
      const json = (await r.json()) as { choices?: { message?: { content?: string } }[] };
      const texto = json.choices?.[0]?.message?.content ?? "";
      return esquemaSalida.parse(JSON.parse(texto.replace(/^\s*```(?:json)?|```\s*$/g, "")));
    },
  };
}

const FABRICAS: Record<string, (e: Entorno) => Modelo | null> = {
  claude,
  gemini: (e) => compatible("Gemini", "https://generativelanguage.googleapis.com/v1beta/openai", e.GEMINI_API_KEY, e.GEMINI_MODELO),
  openai: (e) => compatible("OpenAI", "https://api.openai.com/v1", e.OPENAI_API_KEY, e.OPENAI_MODELO),
  groq: (e) => compatible("Groq", "https://api.groq.com/openai/v1", e.GROQ_API_KEY, e.GROQ_MODELO),
  /** Corre en un equipo propio: los datos no salen de la institución. */
  ollama: (e) => compatible("Ollama", e.OLLAMA_URL || "http://localhost:11434/v1", undefined, e.OLLAMA_MODELO, true),
  otro: (e) => (e.IA_URL ? compatible(e.IA_NOMBRE || "IA", e.IA_URL, e.IA_API_KEY, e.IA_MODELO) : null),
};

export function modelosActivos(e: Entorno = process.env): Modelo[] {
  return (e.TRAYECTA_IA ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .flatMap((x) => FABRICAS[x]?.(e) ?? []);
}
