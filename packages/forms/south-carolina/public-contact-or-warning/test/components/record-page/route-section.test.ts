import { describe, it } from "vitest";

import { RouteSection } from "../../../src/components/record-page/route-section";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

describe("RouteSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(recordPage, page => page.routeSection, RouteSection));
    });
});
