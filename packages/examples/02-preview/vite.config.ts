import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    // relative, so the built page works from whatever folder it is served in: vainavicz.dev serves it from previews/atom-forms/
    base: "./",
    plugins: [react()],
    // silences Bootstrap 5.3's Sass deprecation warnings
    css: {
        preprocessorOptions: {
            scss: {
                silenceDeprecations: ["import", "global-builtin", "color-functions", "if-function"]
            }
        }
    },
    preview: {
        port: 3005,
        strictPort: true
    },
    server: {
        port: 3005,
        strictPort: true
    }
});
