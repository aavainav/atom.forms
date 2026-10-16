import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FTimelineHeading from "../../src/components/timeline/timeline-heading";

describe("FTimelineHeading", () => {
    it("is a heading holding what it is given", () => {
        expect(renderToStaticMarkup(createElement(FTimelineHeading, null, "Today"))).toBe('<div class="f-timeline__heading">Today</div>');
    });
});
