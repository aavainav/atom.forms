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

/** A section component, mounted over the section it draws, the headings it leaves to paper, and the labels it shows only in the wizard. */
interface IMarkedSection {
    readonly name: string;
    readonly paperOnly: ReadonlyArray<string>;
    /** As a label reads, with the space it leaves for a required mark. */
    readonly wizardOnly: ReadonlyArray<string>;

    mount(): Promise<{ readonly definition: SectionDefinition<SectionModel> }>;
}

const sections: ReadonlyArray<IMarkedSection> = [
    { name: "AgencySection", paperOnly: ["STATE OF SOUTH CAROLINAPUBLIC CONTACT / WARNING"], wizardOnly: [], mount: () => mountRecordSection(page => page.agencySection, AgencySection) },
    // the person section is drawn in three parts, each marked with it, so its step shows all three
    { name: "PersonSection", paperOnly: [], wizardOnly: [], mount: () => mountRecordSection(page => page.personSection, PersonSection) },
    { name: "PersonRaceSection", paperOnly: [], wizardOnly: [], mount: () => mountRecordSection(page => page.personSection, PersonRaceSection) },
    // paper labels each box in a cell beside it
    { name: "LatitudeLongitudeSection", paperOnly: ["LATITUDE", "LONGITUDE"], wizardOnly: ["Latitude ", "Longitude "], mount: () => mountRecordSection(page => page.personSection, LatitudeLongitudeSection) },
    { name: "RouteSection", paperOnly: [], wizardOnly: [], mount: () => mountRecordSection(page => page.routeSection, RouteSection) },
    { name: "StopSection", paperOnly: [], wizardOnly: [], mount: () => mountRecordSection(page => page.stopSection, StopSection) },
    { name: "VehicleSection", paperOnly: [], wizardOnly: [], mount: () => mountRecordSection(page => page.vehicleSection, VehicleSection) },
    { name: "OfficerSection", paperOnly: [], wizardOnly: [], mount: () => mountRecordSection(page => page.officerSection, OfficerSection) },
    // each "specify" line follows its Other box on paper, which names it
    { name: "NatureOfContactSection", paperOnly: ["NATURE OF CONTACT (CHECK ONLY ONE)"], wizardOnly: ["Specify "], mount: () => mountRecordSection(page => page.natureOfContactSection, NatureOfContactSection) },
    { name: "PrimaryReasonSection", paperOnly: ["RECORD CONTACTPRIMARY REASON FOR CONTACT (CHECK ONLY ONE)"], wizardOnly: ["Specify "], mount: () => mountRecordSection(page => page.primaryReasonSection, PrimaryReasonSection) },
    { name: "SearchesSection", paperOnly: ["SEARCHES (CHECK ALL THAT APPLY)"], wizardOnly: ["Specify "], mount: () => mountRecordSection(page => page.searchesSection, SearchesSection) }
];

describe("the record page's sections in the wizard layout", () => {
    it.each(sections)("$name marks itself with its section, its headings shown only on paper and its own labels only in the wizard", async ({ paperOnly, wizardOnly, mount }) => {
        const { definition } = await mount();

        expect(Array.from(document.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"))).toEqual([definition.id]);
        expect(Array.from(document.querySelectorAll(".f-show-in--paper"), heading => heading.textContent)).toEqual(paperOnly);
        expect(Array.from(document.querySelectorAll(".f-show-in--wizard"), label => label.textContent)).toEqual(wizardOnly);
    });
});
