import { describe, expect, it } from "vitest";
import { SectionDefinition, SectionModel } from "@forms/core";

import { AgencySection } from "../../../src/components/record-page/agency-section";
import { LatitudeLongitudeSection } from "../../../src/components/record-page/latitude-longitude-section";
import { NatureOfContactSection } from "../../../src/components/record-page/nature-of-contact-section";
import { OfficerSection } from "../../../src/components/record-page/officer-section";
import { PersonRaceSection } from "../../../src/components/record-page/person-race-section";
import { PersonSection } from "../../../src/components/record-page/person-section";
import { PrimaryReasonSection } from "../../../src/components/record-page/primary-reason-section";
import { RouteSection } from "../../../src/components/record-page/route-section";
import { SearchesSection } from "../../../src/components/record-page/searches-section";
import { StopSection } from "../../../src/components/record-page/stop-section";
import { VehicleSection } from "../../../src/components/record-page/vehicle-section";
import { mountRecordSection } from "../../fixtures/mount";

/** A section component, mounted over the section it draws, and the headings it leaves to paper. */
interface IMarkedSection {
    readonly name: string;
    readonly paperOnly: ReadonlyArray<string>;

    mount(): Promise<{ readonly definition: SectionDefinition<SectionModel> }>;
}

const sections: ReadonlyArray<IMarkedSection> = [
    { name: "AgencySection", paperOnly: [], mount: () => mountRecordSection(page => page.agencySection, AgencySection) },
    // the person section is drawn in three parts, each marked with it, so its step shows all three
    { name: "PersonSection", paperOnly: [], mount: () => mountRecordSection(page => page.personSection, PersonSection) },
    { name: "PersonRaceSection", paperOnly: [], mount: () => mountRecordSection(page => page.personSection, PersonRaceSection) },
    { name: "LatitudeLongitudeSection", paperOnly: [], mount: () => mountRecordSection(page => page.personSection, LatitudeLongitudeSection) },
    { name: "RouteSection", paperOnly: [], mount: () => mountRecordSection(page => page.routeSection, RouteSection) },
    { name: "StopSection", paperOnly: [], mount: () => mountRecordSection(page => page.stopSection, StopSection) },
    { name: "VehicleSection", paperOnly: [], mount: () => mountRecordSection(page => page.vehicleSection, VehicleSection) },
    { name: "OfficerSection", paperOnly: [], mount: () => mountRecordSection(page => page.officerSection, OfficerSection) },
    { name: "NatureOfContactSection", paperOnly: ["NATURE OF CONTACT (CHECK ONLY ONE)"], mount: () => mountRecordSection(page => page.natureOfContactSection, NatureOfContactSection) },
    { name: "PrimaryReasonSection", paperOnly: ["RECORD CONTACTPRIMARY REASON FOR CONTACT (CHECK ONLY ONE)"], mount: () => mountRecordSection(page => page.primaryReasonSection, PrimaryReasonSection) },
    { name: "SearchesSection", paperOnly: ["SEARCHES (CHECK ALL THAT APPLY)"], mount: () => mountRecordSection(page => page.searchesSection, SearchesSection) }
];

describe("the record page's sections in the wizard layout", () => {
    it.each(sections)("$name marks itself with its section, its headings shown only on paper", async ({ paperOnly, mount }) => {
        const { definition } = await mount();

        expect(Array.from(document.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"))).toEqual([definition.id]);
        expect(Array.from(document.querySelectorAll(".f-show-in--paper"), heading => heading.textContent)).toEqual(paperOnly);
    });
});
