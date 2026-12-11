import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  logging: {
    // Next registra en la terminal los argumentos de cada Server Action, y
    // entre ellos van contraseñas y códigos de verificación en claro.
    serverFunctions: false,
  },
};

export default nextConfig;
