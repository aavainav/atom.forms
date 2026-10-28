import { describe, expect, it } from "vitest";
import { SectionModel } from "@forms/core";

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
import { mountSection, recordPage } from "../../fixtures/section";

/** A section component, mounted over the section it draws, the headings it leaves to paper, and the labels it shows only in the wizard. */
interface IMarkedSection {
    readonly name: string;
    readonly paperOnly: ReadonlyArray<string>;
    /** As a label reads, with the space it leaves for a required mark. */
    readonly wizardOnly: ReadonlyArray<string>;

    mount(): Promise<{ section(): SectionModel }>;
}

const sections: ReadonlyArray<IMarkedSection> = [
    { name: "AgencySection", paperOnly: ["STATE OF SOUTH CAROLINAPUBLIC CONTACT / WARNING"], wizardOnly: [], mount: () => mountSection(recordPage, page => page.agencySection, AgencySection) },
    // the person section is drawn in three parts, each marked with it, so its step shows all three
    { name: "PersonSection", paperOnly: [], wizardOnly: [], mount: () => mountSection(recordPage, page => page.personSection, PersonSection) },
    { name: "PersonRaceSection", paperOnly: [], wizardOnly: [], mount: () => mountSection(recordPage, page => page.personSection, PersonRaceSection) },
    // paper labels each box in a cell beside it
    { name: "LatitudeLongitudeSection", paperOnly: ["LATITUDE", "LONGITUDE"], wizardOnly: ["Latitude ", "Longitude "], mount: () => mountSection(recordPage, page => page.personSection, LatitudeLongitudeSection) },
    { name: "RouteSection", paperOnly: [], wizardOnly: [], mount: () => mountSection(recordPage, page => page.routeSection, RouteSection) },
    { name: "StopSection", paperOnly: [], wizardOnly: [], mount: () => mountSection(recordPage, page => page.stopSection, StopSection) },
    { name: "VehicleSection", paperOnly: [], wizardOnly: [], mount: () => mountSection(recordPage, page => page.vehicleSection, VehicleSection) },
    { name: "OfficerSection", paperOnly: [], wizardOnly: [], mount: () => mountSection(recordPage, page => page.officerSection, OfficerSection) },
    // each "specify" line follows its Other box on paper, which names it
    { name: "NatureOfContactSection", paperOnly: ["NATURE OF CONTACT (CHECK ONLY ONE)"], wizardOnly: ["Specify "], mount: () => mountSection(recordPage, page => page.natureOfContactSection, NatureOfContactSection) },
    { name: "PrimaryReasonSection", paperOnly: ["RECORD CONTACTPRIMARY REASON FOR CONTACT (CHECK ONLY ONE)"], wizardOnly: ["Specify "], mount: () => mountSection(recordPage, page => page.primaryReasonSection, PrimaryReasonSection) },
    { name: "SearchesSection", paperOnly: ["SEARCHES (CHECK ALL THAT APPLY)"], wizardOnly: ["Specify "], mount: () => mountSection(recordPage, page => page.searchesSection, SearchesSection) }
];

describe("the record page's sections in the wizard layout", () => {
    it.each(sections)("$name marks itself with its section, its headings shown only on paper and its own labels only in the wizard", async ({ paperOnly, wizardOnly, mount }) => {
        const { definition } = (await mount()).section();

        expect(Array.from(document.querySelectorAll(".f-section"), section => section.getAttribute("data-section-id"))).toEqual([definition.id]);
        expect(Array.from(document.querySelectorAll(".f-show-in--paper"), heading => heading.textContent)).toEqual(paperOnly);
        expect(Array.from(document.querySelectorAll(".f-show-in--wizard"), label => label.textContent)).toEqual(wizardOnly);
    });
});
