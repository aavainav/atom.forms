import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import CollisionPage from "../../../src/components/collision-page/collision-page";
import { collisionPage, mountPage } from "../../fixtures/section";

// sections are replaced with named markers to check the composition
function marker(name: string) {
    return () => createElement("div", { "data-testid": name });
}

vi.mock("../../../src/components/collision-page/header-section", () => ({ HeaderSection: marker("header") }));
vi.mock("../../../src/components/collision-page/collision-section", () => ({ CollisionSection: marker("collision") }));
vi.mock("../../../src/components/collision-page/collision-details-section", () => ({ CollisionDetailsSection: marker("collision-details") }));
vi.mock("../../../src/components/collision-page/collision-location-section", () => ({ CollisionLocationSection: marker("collision-location") }));
vi.mock("../../../src/components/collision-page/crash-information-section", () => ({ CrashInformationSection: marker("crash-information") }));
vi.mock("../../../src/components/collision-page/route-section", () => ({ RouteSection: marker("route") }));
vi.mock("../../../src/components/collision-page/route-details-section", () => ({ RouteDetailsSection: marker("route-details") }));
vi.mock("../../../src/components/collision-page/base-intersection-section", () => ({ BaseIntersectionSection: marker("base-intersection") }));
vi.mock("../../../src/components/collision-page/second-intersection-section", () => ({ SecondIntersectionSection: marker("second-intersection") }));
vi.mock("../../../src/components/collision-page/coordinates-section", () => ({ CoordinatesSection: marker("coordinates") }));
vi.mock("../../../src/components/collision-page/trafficway-section", () => ({ TrafficwaySection: marker("trafficway") }));
vi.mock("../../../src/components/collision-page/barrier-section", () => ({ BarrierSection: marker("barrier") }));
vi.mock("../../../src/components/collision-page/conditions-section", () => ({ ConditionsSection: marker("conditions") }));
vi.mock("../../../src/components/collision-page/harmful-event-section", () => ({ HarmfulEventSection: marker("harmful-event") }));
vi.mock("../../../src/components/collision-page/junction-section", () => ({ JunctionSection: marker("junction") }));
vi.mock("../../../src/components/collision-page/work-zone-section", () => ({ WorkZoneSection: marker("work-zone") }));
vi.mock("../../../src/components/collision-page/witness-section", () => ({ WitnessSection: marker("witness") }));
vi.mock("../../../src/components/collision-page/collision-officer-section", () => ({ CollisionOfficerSection: marker("collision-officer") }));

/** Draws the page over a real form; every section is mocked away, so only the page's own layout is drawn. */
async function mount(): Promise<HTMLElement> {
    return (await mountPage(collisionPage, CollisionPage)).container;
}

function findMarker(container: HTMLElement, name: string): HTMLElement {
    return container.querySelector(`[data-testid="${name}"]`)!;
}

describe("CollisionPage", () => {
    it("renders every section", async () => {
        const container = await mount();

        [
            "header", "collision", "route-details", "collision-details", "route", "base-intersection", "second-intersection", "collision-location", "coordinates",
            "trafficway", "barrier", "crash-information", "conditions", "harmful-event", "junction", "work-zone", "witness", "collision-officer"
        ]
            .forEach(name => expect(findMarker(container, name)).not.toBeNull());
    });

    it("groups the route, both intersections, and the GPS coordinates into one row, side by side", async () => {
        const container = await mount();
        const row = findMarker(container, "route").closest(".f-form-stackpanel.flex-row");

        expect(row).not.toBeNull();
        expect(row!.contains(findMarker(container, "base-intersection"))).toBe(true);
        expect(row!.contains(findMarker(container, "second-intersection"))).toBe(true);
        expect(row!.contains(findMarker(container, "coordinates"))).toBe(true);
    });

    /** As the paper form lays them out: three columns across the top of the page. */
    it("stacks the collision, the route's details and the collision's questions at the start of that row, and the city or town over the coordinates at its end", async () => {
        const container = await mount();
        const row = findMarker(container, "route").closest(".f-form-stackpanel.flex-row")!;
        const column = (name: string) => findMarker(container, name).closest(".f-form-stackpanel.flex-column");
        const columns = Array.from(row.children);

        expect(columns.indexOf(column("collision")!)).toBe(0);
        expect(column("route-details")).toBe(column("collision"));
        expect(column("collision-details")).toBe(column("collision"));
        expect(columns.indexOf(column("collision-location")!)).toBe(columns.length - 1);
        expect(column("coordinates")).toBe(column("collision-location"));
    });

    it("keeps the crash information band out of that row", async () => {
        const container = await mount();
        const row = findMarker(container, "route").closest(".f-form-stackpanel.flex-row")!;

        expect(row.contains(findMarker(container, "crash-information"))).toBe(false);
    });
});
