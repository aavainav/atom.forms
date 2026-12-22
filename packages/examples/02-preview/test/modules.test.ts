import { describe, expect, it } from "vitest";

import mainSource from "../src/main.tsx?raw";
import { modules } from "../src/modules";

/** Each name the code imports from: `import ... from "name";` or `import "name";`, a line each. */
function toImports(source: string): string[] {
    return Array.from(source.matchAll(/^import (?:.+ from )?"(.+)";$/gm), match => match[1]);
}

describe("modules", () => {
    it("are what main.tsx imports, and the JSX runtime its JSX compiles to, so code sent in its place may import them too", () => {
        expect(Object.keys(modules).sort()).toEqual([...toImports(mainSource), "react/jsx-runtime"].sort());
    });
});
