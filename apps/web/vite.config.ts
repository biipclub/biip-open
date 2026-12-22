import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwind()],
  server: {
    port: 4420,
    proxy: {
      "/api": { target: "http://127.0.0.1:8787", ws: true },
      "/partytracks": "http://127.0.0.1:8787",
    },
  },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          router: ["@tanstack/react-router", "@tanstack/react-query"],
          motion: ["motion"],
          media: ["partytracks/client", "rxjs", "webrtc-adapter"],
        },
      },
    },
  },
});
