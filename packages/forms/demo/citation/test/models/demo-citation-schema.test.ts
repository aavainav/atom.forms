import { describe, expect, it } from "vitest";

import { schema } from "../fixtures/form";
import { getVisibleFields } from "../fixtures/section";

describe("DemoCitationFormSchema", () => {
    /** A box added later fails this until someone decides whether a public copy may show it. */
    it("says what every box it draws holds, or that it is public", () => {
        const fields = schema.formDefinition.children.flatMap(page => page.children.flatMap(section => getVisibleFields(section)));

        expect(fields.map(field => [field.name, field.personal ?? "public"])).toEqual([
            ["violator-first-name", "person"],
            ["violator-last-name", "person"],
            ["violator-date-of-birth", "person"],
            ["violator-sex", "public"],
            ["violator-address", "address"],
            ["violator-city", "address"],
            ["violator-state", "address"],
            ["violator-zip-code", "address"],
            ["vehicle-year", "public"],
            ["vehicle-make", "public"],
            ["vehicle-model", "public"],
            ["vehicle-plate", "vehicle"],
            ["vehicle-plate-state", "public"],
            ["charge-citation-number", "public"],
            ["charge-violation-date", "public"],
            ["charge-violation-time", "public"],
            ["charge-location", "public"],
            ["charge-statute", "public"],
            ["charge-description", "public"],
            ["charge-fine", "public"],
            ["officer-name", "public"],
            ["officer-badge-number", "public"],
            ["court-name", "public"],
            ["court-date", "public"],
            ["court-time", "public"]
        ]);
    });
});
