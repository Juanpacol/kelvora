import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // The security policy of the site blocks data: addresses, so small fonts stay as files.
  build: { assetsInlineLimit: 0 },
  // AWS accepts calls and logins only from this port.
  server: { port: 5173, strictPort: true },
});
