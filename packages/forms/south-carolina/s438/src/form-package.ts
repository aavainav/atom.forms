import { IFormPackage } from "@forms/catalog";

export const S438Citation: IFormPackage = {
    load: () => import(/* webpackChunkName: "s438-citation-form" */ "./module").then(module => module.S438CitationModule)
};
