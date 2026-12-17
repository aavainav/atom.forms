import { defineFormsConfig } from "../../vitest.config.base.mts";

/** Runs under `node`: nothing here loads the `@forms/core` barrel, and tests import deep paths to keep it so. */
export default defineFormsConfig({ name: "@forms/feature-violations", environment: "node" });
