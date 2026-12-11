import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const t = "http://localhost:5000"; // Flask in dev
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": t, "/connect": t, "/google/callback": t, "/facebook/callback": t, "/instagram/callback": t, "/tiktok/callback": t } },
});
