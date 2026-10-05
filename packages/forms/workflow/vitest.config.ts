import { defineFormsConfig } from "../vitest.config.base.mts";

/** Not `node`: the `@forms/core` barrel loads bootstrap's tooltip, which reads `document` on import. */
export default defineFormsConfig({ name: "@forms/workflow" });
