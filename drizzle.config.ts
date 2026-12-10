import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";

// VS Code/local CLI: prefer .env.local, then fall back to .env.
// Production hosts provide DATABASE_URL through their secret environment settings.
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is required. Set it in .env.local or your hosting provider's environment variables."
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: {
    url: databaseUrl,
  },
});
