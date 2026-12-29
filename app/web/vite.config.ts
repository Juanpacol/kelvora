import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // The security policy of the site blocks data: addresses, so small fonts stay as files.
  build: { assetsInlineLimit: 0 },
  // AWS accepts calls and logins only from this port.
  server: {
    port: 5173,
    strictPort: true,
    // For scripts/dev.sh, so the browser sees one address for the app and the API.
    proxy: { "/api": { target: "http://127.0.0.1:3000", rewrite: (path) => path.replace(/^\/api/, "") } },
  },
});
