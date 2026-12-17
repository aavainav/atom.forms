export { IViolationsConfiguration, ViolationsModule } from "./module";
// exported for the renderer to mount, keeping this package below it
export { ViolationsContents, ViolationsOption } from "./components";
export type { IViolationsContentsProps, IViolationsOptionProps } from "./components";
export { IViolationRegistrationService, IViolationSelectorService, IViolationService, ViolationSelectorService, ViolationService } from "./services";
export { isViolationsClosed, toViolations, ViolationList } from "./models";
export { standardViolationLists, ViolationListId } from "./violations";

export type { IViolation, IViolationBinding, IViolationListDefinition, IViolationsAdded, ViolationRow } from "./models";

// nothing reaches ./generated: each list loads through its definition's dynamic import
