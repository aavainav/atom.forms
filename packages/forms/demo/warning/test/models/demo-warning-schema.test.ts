import { describe, expect, it } from "vitest";

import { schema } from "../fixtures/form";
import { getVisibleFields } from "../fixtures/section";

describe("DemoWarningFormSchema", () => {
    /** A box added later fails this until someone decides whether a public copy may show it; a tick box can't be blacked out, so it is public. */
    it("says what every box it draws holds, or that it is public", () => {
        const fields = schema.formDefinition.children.flatMap(page => page.children.flatMap(section => getVisibleFields(section)));

        expect(fields.map(field => [field.name, field.personal ?? "public"])).toEqual([
            ["header-warning-number", "public"],
            ["person-first-name", "person"],
            ["person-last-name", "person"],
            ["person-date-of-birth", "person"],
            ["person-sex", "public"],
            ["person-address", "address"],
            ["person-city", "address"],
            ["person-state", "address"],
            ["person-zip-code", "address"],
            ["vehicle-year", "public"],
            ["vehicle-make", "public"],
            ["vehicle-model", "public"],
            ["vehicle-plate", "vehicle"],
            ["vehicle-plate-state", "public"],
            ["stop-date", "public"],
            ["stop-time", "public"],
            ["stop-location", "public"],
            ["reason-speeding", "public"],
            ["reason-lane-use", "public"],
            ["reason-equipment", "public"],
            ["reason-seat-belt", "public"],
            ["reason-other", "public"],
            ["reason-other-specify", "public"],
            ["officer-name", "public"],
            ["officer-badge-number", "public"],
            ["officer-issued-date", "public"],
            ["officer-issued-time", "public"]
        ]);
    });
});
