import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FStatusBarGroup from "../../src/components/status-bar/status-bar-group";

type Props = Parameters<typeof FStatusBarGroup>[0];

const render = (props: Props = {}): string => renderToStaticMarkup(createElement(FStatusBarGroup, props, "Saved"));

describe("FStatusBarGroup", () => {
    it("is a group at the start of the status bar, holding what it is given", () => {
        expect(render()).toBe('<div class="f-status-bar__group">Saved</div>');
    });

    it("can sit at the end of the status bar", () => {
        expect(render({ align: "end" })).toContain('class="f-status-bar__group f-status-bar__group--end"');
    });
});
