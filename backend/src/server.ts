import "dotenv/config";
import { AppDataSource } from "./config/data-source";
import { createApp } from "./app";

AppDataSource.initialize().then(() => {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => console.log(`API en http://localhost:${port}`));
}).catch((e) => { console.error("No se pudo conectar a MongoDB", e); process.exit(1); });
