import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FTimeline from "../../src/components/timeline/timeline";

describe("FTimeline", () => {
    it("is a timeline holding what it is given", () => {
        expect(renderToStaticMarkup(createElement(FTimeline, null, "Saved"))).toBe('<div class="f-timeline">Saved</div>');
    });
});
