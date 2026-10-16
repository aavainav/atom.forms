import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FLabel from "../../src/components/form-label/form-label";

type Props = Parameters<typeof FLabel>[0];

const render = (props: Props = {}): string => renderToStaticMarkup(createElement(FLabel, props, "Owner"));

describe("FLabel", () => {
    /** Its colour is the palette's secondary, which has a night value as well as a day one. */
    it("shows its text as a small, secondary, left aligned block", () => {
        const markup = render();

        expect(markup).toContain("f-label d-block f-label--size-6 text-start f-label--secondary");
        expect(markup).toContain(">Owner<");
    });

    it("takes a size, an alignment and a colour", () => {
        const markup = render({ fontSize: "3", textAlignment: "center", textColor: "danger" });

        expect(markup).toContain("f-label--size-3");
        expect(markup).toContain("text-center");
        expect(markup).toContain("f-label--danger");
    });

    /** A form's black bands carry white text. */
    it("takes white text from the form's own palette, for a title on a black band", () => {
        const markup = render({ textColor: "white" });

        expect(markup).toContain("f-label--white");
        expect(markup).not.toContain("text-white");
    });

    it("sets no spacing of its own by default", () => {
        expect(render()).not.toContain("style=");
    });

    it("takes a margin and a padding", () => {
        const markup = render({ margin: { bottom: 16 }, padding: 4 });

        expect(markup).toContain("margin-bottom:16px");
        expect(markup).toContain("padding-top:4px");
    });
});
