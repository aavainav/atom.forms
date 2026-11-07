import { IFormPackage } from "@forms/catalog";

export const PublicContactOrWarning: IFormPackage = {
    load: () => import(/* webpackChunkName: "public-contact-or-warning-form" */ "./module").then(module => module.PublicContactOrWarningModule)
};
