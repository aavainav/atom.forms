import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FToolbarGroup from "../../src/components/toolbar/toolbar-group";

type Props = Parameters<typeof FToolbarGroup>[0];

const render = (props: Props = {}): string => renderToStaticMarkup(createElement(FToolbarGroup, props, "Save"));

describe("FToolbarGroup", () => {
    it("is a group at the start of the toolbar, holding what it is given", () => {
        expect(render()).toBe('<div class="f-toolbar__group">Save</div>');
    });

    it("can sit at the end of the toolbar", () => {
        expect(render({ align: "end" })).toContain('class="f-toolbar__group f-toolbar__group--end"');
    });

    it("takes an id", () => {
        expect(render({ id: "options" })).toContain('id="options"');
    });
});
