import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FCopyLine from "../../src/components/print/copy-line";

type Props = Parameters<typeof FCopyLine>[0];

/** The second of three pages of a court copy, printed at 2:05 in the afternoon. */
const props: Props = { copyName: "Court copy", pageCount: 3, pageNumber: 2, printedAt: new Date(2026, 11, 12, 14, 5), reportNumber: "2026-0001", reportNumberTerm: "citation number" };

const render = (overrides: Partial<Props> = {}): string => renderToStaticMarkup(createElement(FCopyLine, { ...props, ...overrides }));

describe("FCopyLine", () => {
    it("names the copy, the report's number, where the page falls and when it was printed", () => {
        expect(render()).toBe('<div class="f-copy-line"><span class="f-copy-line__copy">Court copy</span><span>Citation number 2026-0001</span><span>Page 2 of 3</span><span>Printed 12/12/2026 1405</span></div>');
    });

    it("leaves the number off a report that has none yet", () => {
        expect(render({ reportNumber: undefined })).not.toContain("Citation number");
    });
});
