import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

import { crossCheckPlugin } from "./server/cross-check-plugin.ts";

export default defineConfig({
    // the cross-check endpoint the Claude assistant calls; unused while the sandbox runs the fake
    plugins: [react(), crossCheckPlugin()],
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
