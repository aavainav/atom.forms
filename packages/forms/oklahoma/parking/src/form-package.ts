import { IFormPackage } from "@forms/catalog";

export const OKParking: IFormPackage = {
    load: () => import(/* webpackChunkName: "ok-parking-form" */ "./module").then(module => module.OKParkingModule)
};
