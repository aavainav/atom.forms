import { describe, expect, it } from "vitest";

import { getVisibleFields } from "../../../fixtures/section";
import { schema } from "../fixtures/form";

describe("DemoCrashFormSchema, Rev. 10/2026", () => {
    /** A box added later fails this until someone decides whether a public copy may show it; a hidden reference is never drawn, so needs no tag. */
    it("says what every box it draws holds, or that it is public", () => {
        const fields = schema.formDefinition.children.flatMap(page => page.children.flatMap(section => getVisibleFields(section)));

        expect(fields.map(field => [field.name, field.personal ?? "public"])).toEqual([
            ["header-report-number", "public"],
            ["collision-date", "public"],
            ["collision-time", "public"],
            ["collision-location", "public"],
            ["collision-city", "public"],
            ["conditions-light", "public"],
            ["conditions-weather", "public"],
            ["officer-name", "public"],
            ["officer-badge-number", "public"],
            ["person-header-person-number", "public"],
            ["person-header-unit-number", "public"],
            ["person-first-name", "person"],
            ["person-last-name", "person"],
            ["person-date-of-birth", "person"],
            ["person-address", "address"],
            ["person-city", "address"],
            ["person-state", "address"],
            ["person-zip-code", "address"],
            ["person-injury-status", "medical"],
            ["person-number", "public"],
            ["unit-number", "public"],
            ["first-name", "person"],
            ["last-name", "person"],
            ["date-of-birth", "person"],
            ["seating-position", "public"],
            ["injury-status", "medical"],
            ["unit-header-unit-number", "public"],
            ["vehicle-year", "public"],
            ["vehicle-make", "public"],
            ["vehicle-model", "public"],
            ["vehicle-plate", "vehicle"],
            ["vehicle-plate-type", "public"],
            ["statute", "public"],
            ["charge", "public"],
            ["narrative-text", "narrative"],
            ["diagram-content", "narrative"]
        ]);
    });
});
