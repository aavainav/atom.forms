import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FRedaction from "../../src/components/print/redaction";

type Props = Parameters<typeof FRedaction>[0];

const render = (props: Props = {}): string => renderToStaticMarkup(createElement(FRedaction, props));

describe("FRedaction", () => {
    /** A text box's own padding, so it stands where a value is drawn, clear of the label above it. */
    it("is a bar named for assistive technology, where a text box draws its value", () => {
        expect(render()).toBe('<div class="f-redaction" role="img" aria-label="Redacted" style="padding-top:16px;padding-inline-end:8px;padding-bottom:4px;padding-inline-start:8px"></div>');
    });

    it("takes the margin and padding of the control it stands in for", () => {
        const markup = render({ margin: { start: 40 }, padding: 0 });

        expect(markup).toContain("margin-inline-start:40px");
        expect(markup).toContain("padding-top:0");
    });
});
