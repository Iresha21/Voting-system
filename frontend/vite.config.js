import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves this app from https://<username>.github.io/<repo-name>/
  // so the base path must match your repo name exactly (with slashes).
  base: "/Voting-system/"
});
