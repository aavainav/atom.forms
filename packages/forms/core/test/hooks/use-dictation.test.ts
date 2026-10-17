// @vitest-environment jsdom
import { act, createElement, useRef } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";

import { dictationEvent, IDictationEventDetail } from "../../src/controllers/dictation-controller";
import { useDictation } from "../../src/hooks/use-dictation";

interface IBoxProps {
    readonly isEnabled: boolean;
}

/** A box that takes dictation, answering whether the words were "fits". */
function Box({ isEnabled }: IBoxProps) {
    const ref = useRef<HTMLDivElement>(null);
    useDictation(ref, isEnabled, async text => text === "fits");

    return createElement("div", { ref, id: "box" });
}

/** Sends the box the words, as the dictation controller would; undefined when nothing answered. */
async function send(element: Element, text: string): Promise<boolean | undefined> {
    let answer: Promise<boolean> | undefined;
    const detail: IDictationEventDetail = { text, respond: isAccepted => { answer = isAccepted; } };
    element.dispatchEvent(new CustomEvent(dictationEvent, { detail }));

    let result: boolean | undefined;
    await act(async () => { result = await answer; });

    return result;
}

describe("useDictation", () => {
    it("answers what was spoken with what the box makes of it", async () => {
        const { container } = mountElement(createElement(Box, { isEnabled: true }));
        const box = container.querySelector("#box")!;

        expect(await send(box, "fits")).toBe(true);
        expect(await send(box, "does not")).toBe(false);
    });

    it("does not answer while the box cannot take dictation", async () => {
        const { container, render } = mountElement(createElement(Box, { isEnabled: true }));

        render(createElement(Box, { isEnabled: false }));

        expect(await send(container.querySelector("#box")!, "fits")).toBeUndefined();
    });

    it("does not answer once the box is gone", async () => {
        const { container, unmount } = mountElement(createElement(Box, { isEnabled: true }));
        const box = container.querySelector("#box")!;

        unmount();

        expect(await send(box, "fits")).toBeUndefined();
    });
});
