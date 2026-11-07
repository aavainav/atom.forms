import { IFormPackage } from "@forms/catalog";

export const OKTraffic: IFormPackage = {
    load: () => import(/* webpackChunkName: "ok-traffic-form" */ "./module").then(module => module.OKTrafficModule)
};
