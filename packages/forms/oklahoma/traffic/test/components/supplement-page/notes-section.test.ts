import { describe, it } from "vitest";

import { NotesSection } from "../../../src/components/supplement-page/notes-section";
import { expectEveryBoxWritesItsField, mountSection, supplementPage } from "../../fixtures/section";

describe("NotesSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(supplementPage, page => page.notesSection, NotesSection));
    });
});
