import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

// Logica dashboard-ului (heatmap, simulare, agenți), copiată din dashboard-nibiru în src/vendor.
const nibiru = fileURLToPath(new URL("./src/vendor/lib", import.meta.url));
const dash = fileURLToPath(new URL("./src/vendor", import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@nibiru": nibiru, "@dash": dash } },
  server: { port: 5190, strictPort: true },
});
