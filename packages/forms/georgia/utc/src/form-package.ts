import { IFormPackage } from "@forms/catalog";

export const GAUTC: IFormPackage = {
    load: () => import(/* webpackChunkName: "ga-utc-form" */ "./module").then(module => module.GAUTCModule)
};
