import { describe, it } from "vitest";

import { DriverActionsSection } from "../../../src/components/person-page/driver-actions-section";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("DriverActionsSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(personPage, page => page.driverActionsSection, DriverActionsSection));
    });
});
