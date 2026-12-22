import { modules } from "./modules";
import { isSandbox, runSandbox } from "./sandbox";

// the page's startup: main.tsx, or, opened as the framing page's sandbox (index.html?sandbox), the code that page
// sends in its place
if (isSandbox()) {
    runSandbox(modules);
} else {
    await import("./main");
}
