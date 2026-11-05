export * from "./module";

export { bootstrapper as DemoCrashFormBootstrapper } from "./bootstrapper";

/** The data contract a host app maps its own record data to and from. */
export type { IDemoCrashCollisionData, IDemoCrashData, IDemoCrashNarrativeData, IDemoCrashPassengerData, IDemoCrashPersonData, IDemoCrashUnitData, IDemoCrashViolationData } from "./mapping";
/** Rev. 10/2026's contract, which differs from the base's only in its unit records. */
export type { IDemoCrashData as IDemoCrash202610Data, IDemoCrashUnitData as IDemoCrash202610UnitData } from "./revisions/2026-10/mapping";
