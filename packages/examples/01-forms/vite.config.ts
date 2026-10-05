import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    // silences Bootstrap 5.3's Sass deprecation warnings
    css: {
        preprocessorOptions: {
            scss: {
                silenceDeprecations: [
                    "import",
                    "global-builtin",
                    "color-functions",
                    "if-function"
                ]
            }
        }
    },
    server: {
        port: 3002,
        strictPort: true, 
    },
});
