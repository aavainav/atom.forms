import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FTimelineEntry from "../../src/components/timeline/timeline-entry";

type Props = Parameters<typeof FTimelineEntry>[0];

const at = new Date(2026, 9, 16, 9, 41).getTime();

const render = (props: Partial<Props> = {}, body?: string): string => renderToStaticMarkup(createElement(FTimelineEntry, { at, title: "Saved", ...props }, body));

describe("FTimelineEntry", () => {
    it("says what happened, and at what time of day", () => {
        const markup = render();

        expect(markup).toContain('<span class="f-timeline__title">Saved</span>');
        expect(markup).toContain(`dateTime="${new Date(at).toISOString()}"`);
        expect(markup).toContain(new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    });

    it("says who did it only when it is told", () => {
        expect(render({ byline: "Philip J. Fry · Author" })).toContain('<div class="f-timeline__byline">Philip J. Fry · Author</div>');
        expect(render()).not.toContain("f-timeline__byline");
    });

    it("holds anything more under it only when it is given some", () => {
        expect(render({}, "Draft → In review")).toContain('<div class="f-timeline__body">Draft → In review</div>');
        expect(render()).not.toContain("f-timeline__body");
    });

    it("has a primary dot unless it is given a colour", () => {
        expect(render()).toContain('class="f-timeline__entry f-timeline__entry--primary"');
        expect(render({ variant: "warning" })).toContain("f-timeline__entry--warning");
    });
});
