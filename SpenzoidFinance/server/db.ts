import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "../shared/schema";

neonConfig.webSocketConstructor = ws;

// Minimal thrower for missing DB operations
const missingDb = () => { throw new Error("No DATABASE_URL configured — database operations are not available in this demo mode."); };

let pool: any = null;
let db: any = {
  select: missingDb,
  insert: missingDb,
  update: missingDb,
  delete: missingDb,
  transaction: missingDb,
};

if (!process.env.DATABASE_URL) {
  console.warn("DATABASE_URL not set — using dummy DB proxy for development");
} else {
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  db = drizzle({ client: pool, schema });
}

export { pool, db };