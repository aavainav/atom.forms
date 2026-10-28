import { describe, it } from "vitest";

import { NotesSection } from "../../../src/components/detail-page/notes-section";
import { detailPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("NotesSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(detailPage, page => page.notesSection, NotesSection));
    });
});
