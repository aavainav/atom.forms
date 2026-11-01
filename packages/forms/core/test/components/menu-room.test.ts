import { describe, expect, it } from "vitest";

import { getMenuRoom } from "../../src/components/field-select/menu-room";

describe("getMenuRoom", () => {
    it("opens below when the menu fits there, even with more room above", () => {
        expect(getMenuRoom(600, 400, 380)).toEqual({ height: 400, side: "bottom" });
    });

    it("opens above when the menu does not fit below and there is more room above", () => {
        expect(getMenuRoom(300, 200, 380)).toEqual({ height: 300, side: "top" });
    });

    it("stays below when neither side fits and below has as much room", () => {
        expect(getMenuRoom(200, 250, 380)).toEqual({ height: 250, side: "bottom" });
    });

    /** A cramped spot still shows a few options. */
    it("is never cut below the floor", () => {
        expect(getMenuRoom(40, 60, 380)).toEqual({ height: 128, side: "bottom" });
    });
});
