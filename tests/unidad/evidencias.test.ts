import { describe, expect, it } from "vitest";

import { coincideFormato, MAXIMO_BYTES, tamanoLegible } from "@/features/evidencias/tipos";
import { esquemaSubida } from "@/features/evidencias/validaciones";
import { crearAlmacenS3, disposicion } from "@/server/almacen/almacen";
import { codificar, firmarUrl } from "@/server/almacen/firma";

const ID = "3f1c2b8e-5d4a-4c1e-9b2a-7e6f5d4c3b2a";

describe("firmarUrl", () => {
  it("reproduce el ejemplo de URL prefirmada publicado por AWS", () => {
    // AWS, «Authenticating Requests: Using Query Parameters (AWS Signature Version 4)».
    const url = firmarUrl({
      metodo: "GET",
      origen: "https://examplebucket.s3.amazonaws.com",
      segmentos: ["test.txt"],
      region: "us-east-1",
      accesoId: "AKIAIOSFODNN7EXAMPLE",
      secreto: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      expiraEn: 86400,
      ahora: new Date("2013-05-24T00:00:00Z"),
    });
    expect(url).toBe(
      "https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256" +
        "&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request" +
        "&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host" +
        "&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404",
    );
  });

  it("rechaza validez fuera de rango", () => {
    const base = { metodo: "GET" as const, origen: "https://x.test", segmentos: ["a"], region: "r", accesoId: "a", secreto: "s" };
    expect(() => firmarUrl({ ...base, expiraEn: 0 })).toThrow();
    expect(() => firmarUrl({ ...base, expiraEn: 604_801 })).toThrow();
  });

  it("codifica como AWS: espacios, eñes y paréntesis, sin tocar letras ni guiones", () => {
    expect(codificar("Año (1)!*'.pdf")).toBe("A%C3%B1o%20%281%29%21%2A%27.pdf");
    expect(codificar("a-b_c.d~e")).toBe("a-b_c.d~e");
  });
});

describe("almacén S3", () => {
  const almacen = crearAlmacenS3({
    origen: "https://br-ficticia.storage.test",
    region: "us-east-1",
    accesoId: "nak_ficticio",
    secreto: "nsk_ficticio",
    bucket: "evidencias",
  });

  it("la subida firma el tamaño y el tipo, y pide al navegador solo el tipo", () => {
    const { url, cabeceras } = almacen.urlSubida("evidencias/u/e", "application/pdf", 1234, 300);
    const u = new URL(url);
    expect(u.pathname).toBe("/evidencias/evidencias/u/e");
    expect(u.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
    expect(u.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url).not.toContain("nsk_ficticio");
    expect(cabeceras).toEqual({ "Content-Type": "application/pdf" });
  });

  it("la descarga fuerza adjunto con el nombre y el tipo", () => {
    const u = new URL(almacen.urlDescarga("evidencias/u/e", { nombre: "Acta ñ.pdf", tipo: "application/pdf" }, 60));
    expect(u.searchParams.get("response-content-type")).toBe("application/pdf");
    expect(u.searchParams.get("response-content-disposition")).toBe(disposicion("Acta ñ.pdf"));
  });

  it("el nombre de descarga no puede romper la cabecera", () => {
    expect(disposicion('a"b\\c\r\nd ñ.pdf')).toBe(
      `attachment; filename="a_b_c__d n.pdf"; filename*=UTF-8''a%22b%5Cc%0D%0Ad%20%C3%B1.pdf`,
    );
  });
});

describe("formato y tamaño", () => {
  const bytes = (...b: number[]) => new Uint8Array(b);

  it("reconoce PDF, JPG y PNG por sus primeros bytes", () => {
    expect(coincideFormato("application/pdf", new TextEncoder().encode("%PDF-1.7"))).toBe(true);
    expect(coincideFormato("image/jpeg", bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(true);
    expect(coincideFormato("image/png", bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe(true);
  });

  it("rechaza contenido de otro formato o demasiado corto", () => {
    expect(coincideFormato("application/pdf", new TextEncoder().encode("<html>"))).toBe(false);
    expect(coincideFormato("image/png", bytes(0xff, 0xd8, 0xff))).toBe(false);
    expect(coincideFormato("application/pdf", bytes(0x25, 0x50))).toBe(false);
    // Una firma a medias no basta: PNG exige sus ocho bytes y PDF sus cinco.
    expect(coincideFormato("image/png", bytes(0x89, 0x50, 0x4e, 0x47, 0x00, 0x00, 0x00, 0x00))).toBe(false);
    expect(coincideFormato("application/pdf", new TextEncoder().encode("%PDF 1.7"))).toBe(false);
    expect(coincideFormato("image/jpeg", bytes(0xff, 0xd8, 0x00))).toBe(false);
  });

  it("muestra el tamaño legible", () => {
    expect(tamanoLegible(900)).toBe("900 B");
    expect(tamanoLegible(1536)).toBe("1,5 KB");
    expect(tamanoLegible(MAXIMO_BYTES)).toBe("5 MB");
  });
});

describe("esquemaSubida", () => {
  const base = { registroTipo: "proyecto", registroId: ID, nombre: "acta.pdf", tipo: "application/pdf", tamano: 1000 };

  it("acepta una subida válida y descarta claves ajenas", () => {
    expect(esquemaSubida.parse({ ...base, propietarioId: ID, clave: "x" })).toEqual(base);
  });

  it("rechaza tipos, tamaños, nombres y registros inválidos", () => {
    for (const cambio of [
      { tipo: "application/msword" },
      { tipo: "image/gif" },
      { tamano: 0 },
      { tamano: MAXIMO_BYTES + 1 },
      { tamano: 1.5 },
      { tamano: "1000" },
      { nombre: "" },
      { nombre: "../../etc/passwd" },
      { nombre: "a\\b.pdf" },
      { nombre: "a\nb.pdf" },
      { nombre: "x".repeat(201) },
      { registroTipo: "recordatorio" },
      { registroId: "abc" },
      { registroTipo: undefined },
    ]) {
      expect(esquemaSubida.safeParse({ ...base, ...cambio }).success, JSON.stringify(cambio)).toBe(false);
    }
  });

  it("un archivo de 5 MB justos se admite", () => {
    expect(esquemaSubida.safeParse({ ...base, tamano: MAXIMO_BYTES }).success).toBe(true);
  });
});
