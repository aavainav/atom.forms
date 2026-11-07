import { IFormPackage } from "@forms/catalog";

export const DemoCrash: IFormPackage = {
    load: () => import("./module").then(module => module.DemoCrashModule)
};
