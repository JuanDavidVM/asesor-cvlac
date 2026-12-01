import { config as cargarEnv } from "dotenv";

// Las pruebas leen TEST_DATABASE_URL de .env.local.
cargarEnv({ path: ".env.local", quiet: true });
cargarEnv({ path: ".env", quiet: true });

process.env.NODE_ENV = "test";
