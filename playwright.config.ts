import { defineConfig } from "@playwright/test";

// Requiere MongoDB corriendo (npm run db) y datos de prueba (npm run seed).
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:5173", screenshot: "on" },
  webServer: [
    { command: "npm run dev --prefix backend", url: "http://localhost:3000/songs", reuseExistingServer: true },
    { command: "npm run dev --prefix frontend", url: "http://localhost:5173", reuseExistingServer: true },
  ],
});
