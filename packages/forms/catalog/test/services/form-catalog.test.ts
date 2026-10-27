import { beforeEach, describe, expect, it } from "vitest";
import { FormModel, Schema } from "@forms/core";

import { IFormCatalogItem, ILoadedFormCatalogItem, FormCatalogService } from "../../src/services/form-catalog";

/** A form class of its own, since a form class backs exactly one definition. */
class CatalogTestForm extends FormModel<any> { }

/** A schema that builds nothing; the catalog never constructs one. */
class CatalogTestSchema extends Schema { }

/** What loading a catalog item resolves to; the catalog only hands it on. */
const loaded: ILoadedFormCatalogItem = { component: () => null, ctor: CatalogTestForm, schema: CatalogTestSchema };

/** A catalog item is only ever stored and handed back before `get` resolves it, so a fake `load` that's never meant to run is enough. */
function item(name: string, version: string, description: string = name): IFormCatalogItem {
    return {
        name,
        description,
        type: "none",
        version,
        load: () => Promise.resolve(loaded)
    };
}

describe("FormCatalogService", () => {
    let catalog: FormCatalogService;

    beforeEach(() => {
        catalog = new FormCatalogService();
    });

    describe("registerCatalogItem", () => {
        it("registers a form under its name and version", () => {
            catalog.registerCatalogItem(item("s438", "1.0.0"));

            expect(catalog.catalogItems.get("s438")?.get("1.0.0")).toBeDefined();
        });

        it("keeps several versions of the same form", () => {
            catalog.registerCatalogItem(item("s438", "1.0.0"));
            catalog.registerCatalogItem(item("s438", "2.0.0"));

            expect(catalog.catalogItems.get("s438")?.size).toBe(2);
        });

        it("keeps different forms apart", () => {
            catalog.registerCatalogItem(item("s438", "1.0.0"));
            catalog.registerCatalogItem(item("tr310", "1.0.0"));

            expect(catalog.catalogItems.size).toBe(2);
        });

        /** Registering the same identity twice is a wiring mistake, and a silent overwrite would hide it. */
        it("refuses the same name and version twice", () => {
            catalog.registerCatalogItem(item("s438", "1.0.0"));

            expect(() => catalog.registerCatalogItem(item("s438", "1.0.0")))
                .toThrowError("A form with the name of s438 and version 1.0.0 has already been registered with the form catalog.");
        });

    });

    describe("get", () => {
        beforeEach(() => {
            catalog.registerCatalogItem(item("s438", "1.0.0"));
            catalog.registerCatalogItem(item("s438", "2.0.0"));
        });

        it("resolves the version an identity names", async () => {
            await expect(catalog.get({ name: "s438", version: "1.0.0" })).resolves.toMatchObject({ version: "1.0.0" });
        });

        /** An identity without a version means the latest, which is what a route that pins no version relies on. */
        it("resolves the latest version when the identity names none", async () => {
            await expect(catalog.get({ name: "s438" })).resolves.toMatchObject({ version: "2.0.0" });
        });

        it("throws for a name it does not hold", async () => {
            await expect(catalog.get({ name: "nothing" }))
                .rejects.toThrowError("Form type with name nothing not found in catalog.");
        });

        it("throws for a version it does not hold", async () => {
            await expect(catalog.get({ name: "s438", version: "9.9.9" }))
                .rejects.toThrowError("Form type with name s438 and version 9.9.9 not found in catalog.");
        });

        /** Versions are compared as strings, so "10.0.0" would sort below "9.0.0". */
        it("compares versions as strings rather than numerically", async () => {
            const stringSorted = new FormCatalogService();
            stringSorted.registerCatalogItem(item("s438", "9.0.0"));
            stringSorted.registerCatalogItem(item("s438", "10.0.0"));

            await expect(stringSorted.get({ name: "s438" })).resolves.toMatchObject({ version: "9.0.0" });
        });

        it("resolves the latest regardless of the order the versions were registered in", async () => {
            const reversed = new FormCatalogService();
            reversed.registerCatalogItem(item("s438", "3.0.0"));
            reversed.registerCatalogItem(item("s438", "1.0.0"));

            await expect(reversed.get({ name: "s438" })).resolves.toMatchObject({ version: "3.0.0" });
        });

        /** `load` builds the form's schema as a side effect, which must never run twice -- a second run would mint a second, incompatible definition tree. */
        it("calls load once per identity once it has loaded, even across repeated or concurrent resolutions", async () => {
            let loadCount = 0;
            const once = new FormCatalogService();
            once.registerCatalogItem({
                name: "s438",
                description: "s438",
                type: "none",
                version: "1.0.0",
                load: () => {
                    loadCount++;
                    return Promise.resolve(loaded);
                }
            });

            await Promise.all([once.get({ name: "s438" }), once.get({ name: "s438" })]);
            await once.get({ name: "s438" });

            expect(loadCount).toBe(1);
        });

        /** A chunk that failed to download, say: asking again tries again, rather than handing back the same failure for good. */
        it("loads again after a load that failed, handing the failure to whoever asked", async () => {
            let attempts = 0;
            const retried = new FormCatalogService();
            retried.registerCatalogItem({
                ...item("s438", "1.0.0"),
                load: () => {
                    attempts++;
                    return attempts === 1 ? Promise.reject(new Error("The form could not be downloaded.")) : item("s438", "1.0.0").load();
                }
            });

            await expect(retried.get({ name: "s438" })).rejects.toThrowError("The form could not be downloaded.");
            await expect(retried.get({ name: "s438" })).resolves.toMatchObject({ version: "1.0.0" });
            expect(attempts).toBe(2);
        });

        it("hands everyone asking during a failed load the same failure, loading once", async () => {
            let attempts = 0;
            const failing = new FormCatalogService();
            failing.registerCatalogItem({
                ...item("s438", "1.0.0"),
                load: () => {
                    attempts++;
                    return Promise.reject(new Error("The form could not be downloaded."));
                }
            });

            const results = await Promise.allSettled([failing.get({ name: "s438" }), failing.get({ name: "s438" })]);

            expect(results.map(result => result.status)).toEqual(["rejected", "rejected"]);
            expect(attempts).toBe(1);
        });
    });

    describe("getLatestVersions", () => {
        it("answers the latest of every registered form, keyed by name", async () => {
            catalog.registerCatalogItem(item("s438", "1.0.0"));
            catalog.registerCatalogItem(item("s438", "2.0.0"));
            catalog.registerCatalogItem(item("tr310", "1.0.0"));

            const latest = await catalog.getLatestVersions();

            expect(latest.size).toBe(2);
            expect(latest.get("s438")?.version).toBe("2.0.0");
            expect(latest.get("tr310")?.version).toBe("1.0.0");
        });

        it("answers an empty map when nothing is registered", async () => {
            await expect(catalog.getLatestVersions()).resolves.toEqual(new Map());
        });
    });
});
