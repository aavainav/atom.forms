import { ModuleConstructor } from "@shrub/core";

/** A form a host can ship, its code fetched only when the host loads it. */
export interface IFormPackage {
    /** Fetches the form's module. */
    readonly load: () => Promise<ModuleConstructor>;
}