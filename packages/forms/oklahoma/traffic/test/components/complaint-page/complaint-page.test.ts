import { describe, expect, it } from "vitest";

import ComplaintPage from "../../../src/components/complaint-page/complaint-page";
import { complaintPage, getPageFieldIds, mountPage } from "../../fixtures/section";

describe("ComplaintPage", () => {
    it("draws every section's boxes", async () => {
        const { page } = await mountPage(complaintPage, ComplaintPage);

        expect(getPageFieldIds(page).filter(id => !document.getElementById(id))).toEqual([]);
    });

    /** The wizard layout shows one marked section at a time, so each must be marked. */
    it("marks each section for the wizard layout", async () => {
        const { container, page } = await mountPage(complaintPage, ComplaintPage);
        const marks = Array.from(container.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"));

        expect(marks).toEqual([page.headerSection, page.defendantSection, page.licenseSection, page.descriptionSection, page.vehicleSection, page.violationSection, page.offenseSection, page.violationInformationSection, page.officerSection, page.swornSection, page.arraignmentSection].map(definition => definition.id));
    });

    /** Each lookup fills the section it is dropped on, so each zone holds its own. */
    it("holds each section a record can be dropped on in a zone of its own", async () => {
        const { container, page } = await mountPage(complaintPage, ComplaintPage);
        const zones = Array.from(container.querySelectorAll(".f-dropzone"), zone => zone.querySelector(".f-section")?.getAttribute("data-section-id"));

        expect(zones).toEqual([page.defendantSection, page.vehicleSection, page.violationSection].map(definition => definition.id));
    });
});
