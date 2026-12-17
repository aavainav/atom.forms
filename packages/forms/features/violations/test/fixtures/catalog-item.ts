import { IFormCatalogItem } from "@forms/catalog";

/** The citation's catalog item, as registered: what the violations option and panel read off one. Its code is never loaded here. */
export function fakeCatalogItem(): IFormCatalogItem {
    return {
        description: "Fake Citation",
        name: "Fake Citation",
        type: "citation",
        version: "1.0",
        load: () => Promise.reject(new Error("A test loaded the catalog item's code."))
    };
}
