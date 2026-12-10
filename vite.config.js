import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Existing REACT_APP_* environment variables keep working unchanged (Netlify settings stay the same).
export default defineConfig({
  plugins: [react()],
  envPrefix: ["VITE_", "REACT_APP_"],
  server: { port: 3001 },
  preview: { port: 3001 },
  build: {
    outDir: "build",
    sourcemap: false, // never publish source maps; upload them privately to Sentry if needed
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          vendor: ["axios", "react-hot-toast"],
        },
      },
    },
  },
});
