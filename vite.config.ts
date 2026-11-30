import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // Throwaway worktree shares installed dependencies with the parent checkout.
  server: { fs: { allow: ["../../.."] } },
  plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
});
