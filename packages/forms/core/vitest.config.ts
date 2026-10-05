import { defineFormsConfig } from "../vitest.config.base.mts";

/** Runs under `node`, so an accidental import of a component or the barrel fails; tests import deep paths. */
export default defineFormsConfig({ name: "@forms/core", environment: "node" });
