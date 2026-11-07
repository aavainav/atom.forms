import { IFormPackage } from "@forms/catalog";

export const DemoWarning: IFormPackage = {
    load: () => import("./module").then(module => module.DemoWarningModule)
};
