/**
 * Guarda de módulo solo-servidor, importable también desde scripts y pruebas.
 *
 * `server-only` de React es la guarda canónica, pero lanza un error en
 * cualquier entorno que no sea React Server Components: eso rompería
 * `drizzle-kit`, los scripts de migración y Vitest. Esta guarda cumple el mismo
 * objetivo (impedir que credenciales y consultas lleguen al bundle del
 * navegador) y sigue funcionando en Node.
 *
 * `server-only` se reserva para `db/client.ts`, que solo importa la aplicación.
 */
if (typeof window !== "undefined") {
  throw new Error(
    "Módulo solo de servidor importado desde el navegador. " +
      "Mueve esta lógica a un Server Component, una Server Action o un Route Handler.",
  );
}

export {};
