import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount } from "@common/testing";

import HeaderSection from "../../../src/components/front-page/header-section";
import { FrontPageModel } from "../../../src/models/front-page/front-page";
import { createForm } from "../../fixtures/form";

/** Draws the header of a real citation's first front page; it holds no fields, so it is handed the section rather than a binding. */
async function mountHeader(): Promise<HTMLElement> {
    const page = (await createForm()).getFrontPageCollection().getFirstPage<FrontPageModel>();

    return mount(createElement(HeaderSection, { section: page.getHeaderSection() })).container;
}

describe("HeaderSection", () => {
    it("prints the ticket's title and who it is between", async () => {
        const lines = Array.from((await mountHeader()).querySelectorAll("h4, h6"), heading => heading.textContent);

        expect(lines).toEqual(["UNIFORM TRAFFIC TICKET", "STATE OF SOUTH CAROLINA", "VERSUS"]);
    });

    it("draws no box, as the header holds no fields", async () => {
        expect((await mountHeader()).querySelector("input, select, textarea, button")).toBeNull();
    });
});
