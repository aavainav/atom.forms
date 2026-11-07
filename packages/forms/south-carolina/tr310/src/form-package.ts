import { IFormPackage } from "@forms/catalog";

export const TR310Crash: IFormPackage = {
    load: () => import(/* webpackChunkName: "tr310-crash-form" */ "./module").then(module => module.TR310Module)
};
