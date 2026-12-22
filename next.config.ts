import type { NextConfig } from "next";

const ID = "[0-9a-f]{8}-[0-9a-f-]{27}";
const a = (source: string, destination: string) => ({ source, destination, permanent: false });

const nextConfig: NextConfig = {
  logging: {
    // Next registra en la terminal los argumentos de cada Server Action, y
    // entre ellos van contraseñas y códigos de verificación en claro.
    serverFunctions: false,
  },

  /**
   * Direcciones de las pantallas anteriores: siguen en marcadores, en correos de
   * recordatorio y en calendarios, así que cada una lleva a su lugar de hoy.
   */
  async redirects() {
    return [
      ...["/publicaciones", "/produccion", "/trayectoria/:categoria"].flatMap((r) => [
        a(`${r}/:id(${ID})`, "/registros?abrir=:id"),
        a(`${r}/:nuevo(nueva|nuevo)`, "/registros/nuevo"),
        a(r, "/registros"),
      ]),
      a(`/recordatorios/:resto+`, "/inicio?agenda=1"),
    ];
  },
};

export default nextConfig;
