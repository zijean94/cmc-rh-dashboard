import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL manquant. Configurez la variable d'environnement DATABASE_URL.");
}

declare global {
  // eslint-disable-next-line no-var
  var __cmcPgClient: ReturnType<typeof postgres> | undefined;
}

const client =
  global.__cmcPgClient ??
  postgres(process.env.DATABASE_URL, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  });

if (process.env.NODE_ENV !== "production") {
  global.__cmcPgClient = client;
}

export const db = drizzle(client, { schema });
export { schema };
