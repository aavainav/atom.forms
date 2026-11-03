import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FListGroupDetail from "../../src/components/list-group-detail/list-group-detail";

type Props = Parameters<typeof FListGroupDetail>[0];

const render = (props: Props = { label: "Status" }): string => renderToStaticMarkup(createElement(FListGroupDetail, props, "Draft"));

describe("FListGroupDetail", () => {
    it("is a list group row, its label before its value", () => {
        const markup = render();

        expect(markup).toContain('class="list-group-item"');
        expect(markup).toContain('<span class="f-list-group-detail__label">Status</span><span class="f-list-group-detail__value">Draft</span>');
    });

    it("carries the id it is given", () => {
        expect(render({ id: "detail-status", label: "Status" })).toContain('id="detail-status"');
    });

    it("cannot be acted on, being a fact rather than one of the items", () => {
        const markup = render();

        expect(markup).not.toContain("list-group-item-action");
        expect(markup).not.toContain("role=\"button\"");
    });
});
