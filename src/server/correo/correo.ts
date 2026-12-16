import "@/server/solo-servidor";

import { obtenerEntornoCorreo } from "@/server/env";

export interface Mensaje {
  para: { correo: string; nombre: string };
  asunto: string;
  html: string;
  texto: string;
}

/** Puerto de envío de correo. Las pruebas usan uno en memoria. */
export interface Correo {
  enviar(mensaje: Mensaje): Promise<void>;
}

/**
 * Brevo, por su API de correo transaccional. Con `fetch`, sin dependencias. Un
 * fallo informa solo el estado HTTP: la respuesta puede repetir direcciones.
 */
export function crearCorreoBrevo(config: { apiKey: string; remitente: { correo: string; nombre: string } }): Correo {
  return {
    async enviar({ para, asunto, html, texto }) {
      const respuesta = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { accept: "application/json", "content-type": "application/json", "api-key": config.apiKey },
        body: JSON.stringify({
          sender: { email: config.remitente.correo, name: config.remitente.nombre },
          to: [{ email: para.correo, name: para.nombre }],
          subject: asunto,
          htmlContent: html,
          textContent: texto,
        }),
        cache: "no-store",
      });
      if (!respuesta.ok) throw new Error(`El proveedor de correo respondió ${respuesta.status}.`);
    },
  };
}

let correo: Correo | null = null;

export function obtenerCorreo(): Correo {
  correo ??= crearCorreoBrevo(obtenerEntornoCorreo());
  return correo;
}
