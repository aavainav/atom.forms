import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FBanner from "../../src/components/banner/banner";

type Props = Parameters<typeof FBanner>[0];

const render = (props: Props): string => renderToStaticMarkup(createElement(FBanner, props, "No ticket number yet."));

describe("FBanner", () => {
    it("is a status message holding what it is given, coloured by its variant", () => {
        expect(render({ variant: "warning" })).toBe('<div class="f-banner f-banner--warning alert alert-warning" role="status"><div class="f-banner__message">No ticket number yet.</div></div>');
    });

    it("takes another colour", () => {
        expect(render({ variant: "danger" })).toContain("alert-danger");
    });

    it("shows what can be done about it at its end, and nothing without one", () => {
        expect(render({ action: createElement("button", undefined, "Try again"), variant: "warning" })).toContain('<div class="f-banner__action"><button>Try again</button></div>');
        expect(render({ variant: "warning" })).not.toContain("f-banner__action");
    });

    /** Nothing dismisses it but what it says no longer holding. */
    it("offers no close button", () => {
        expect(render({ variant: "warning" })).not.toContain("btn-close");
    });
});
