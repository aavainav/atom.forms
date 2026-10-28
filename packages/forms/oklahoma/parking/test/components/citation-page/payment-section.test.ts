import { describe, it } from "vitest";

import { PaymentSection } from "../../../src/components/citation-page/payment-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("PaymentSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(citationPage, page => page.paymentSection, PaymentSection));
    });
});
