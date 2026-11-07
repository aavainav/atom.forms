import { IFormPackage } from "@forms/catalog";

export const DemoCitation: IFormPackage = {
    load: () => import("./module").then(module => module.DemoCitationModule)
};
