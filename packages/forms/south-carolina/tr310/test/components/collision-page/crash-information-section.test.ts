import { describe, expect, it } from "vitest";

import { CrashInformationSection } from "../../../src/components/collision-page/crash-information-section";
import { collisionPage, mountSection } from "../../fixtures/section";

describe("CrashInformationSection", () => {
    it("ticks Pictures Taken from the band", async () => {
        const mounted = await mountSection(collisionPage, page => page.collisionSection, CrashInformationSection);
        const picturesTaken = mounted.section().picturesTaken;

        await mounted.enter(picturesTaken);

        expect(mounted.value(picturesTaken)).toBe(true);
    });

    it("leads with its label, the box after it", async () => {
        const mounted = await mountSection(collisionPage, page => page.collisionSection, CrashInformationSection);
        const box = mounted.box(mounted.section().picturesTaken)!;

        expect(box.previousElementSibling?.textContent).toBe("Crash Information (Check if Pictures Taken)");
    });
});
