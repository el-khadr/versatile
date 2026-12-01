import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  driver: "pglite",
  schema: "./db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: "./.data/pglite",
  },
});