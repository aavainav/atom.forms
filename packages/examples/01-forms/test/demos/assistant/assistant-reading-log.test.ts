import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IReportTranscript } from "@forms/report-viewer";

import AssistantReadingLog from "../../../src/demos/assistant/assistant-reading-log";
import { IAssistantReading, SandboxAssistantKind } from "../../../src/forms/sandbox-report-assistant";

const transcript: IReportTranscript = {
    fields: [
        { key: "f1", label: "Make", location: "Unit 1 · Vehicle", value: "Ford" },
        { key: "f2", label: "Model", location: "Unit 1 · Vehicle", value: "" },
        { key: "f3", label: "Weather", location: "Crash · Conditions", value: "Clear" }
    ],
    identity: { name: "Demo Crash Report", version: "2026-10" }
};

/** A reading of the transcript, finished with what it is given. */
function reading(changes: Partial<IAssistantReading> = {}): IAssistantReading {
    return { at: 0, id: 1, kind: "fake", transcript, ...changes };
}

interface IMountOptions {
    readonly kind?: SandboxAssistantKind;
    readonly readings?: ReadonlyArray<IAssistantReading>;
}

/** Mounts the log, with every callback a spy; the fake and no readings unless told otherwise. */
function mount(options: IMountOptions = {}) {
    const props = {
        kind: options.kind ?? "fake",
        readings: options.readings ?? [],
        onClear: vi.fn(),
        onKindChange: vi.fn(),
        onStartOver: vi.fn()
    };
    const { container } = mountElement(createElement(AssistantReadingLog, props));

    return { container, props };
}

describe("AssistantReadingLog", () => {
    it("says none yet before anything was read, with nothing to clear", () => {
        const { container } = mount();

        expect(container.querySelector("#assistant-demo-readings")!.textContent).toBe("None yet.");
        expect(container.querySelector<HTMLButtonElement>("#assistant-demo-clear")!.disabled).toBe(true);
    });

    it("names the assistant chosen and says what it is", () => {
        const { container } = mount({ kind: "claude" });

        expect(container.querySelector<HTMLSelectElement>("#assistant-demo-kind")!.value).toBe("claude");
        expect(container.querySelector("#assistant-demo-description")!.textContent).toContain("needs Console credits");
    });

    it("says which assistant was chosen", () => {
        const { container, props } = mount();
        const select = container.querySelector<HTMLSelectElement>("#assistant-demo-kind")!;

        act(() => {
            select.value = "claude";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });

        expect(props.onKindChange).toHaveBeenCalledWith("claude");
    });

    it("starts over, and clears the readings, when asked", () => {
        const { container, props } = mount({ readings: [reading({ findings: [] })] });

        act(() => container.querySelector<HTMLButtonElement>("#assistant-demo-start-over")!.click());
        act(() => container.querySelector<HTMLButtonElement>("#assistant-demo-clear")!.click());

        expect(props.onStartOver).toHaveBeenCalledOnce();
        expect(props.onClear).toHaveBeenCalledOnce();
    });

    it("says how each reading stands: under way, failed, or how many it suggested", () => {
        const { container } = mount({ readings: [reading({ id: 3 }), reading({ error: "The cross-check failed (502).", id: 2 }), reading({ findings: [], id: 1 })] });
        const headings = [...container.querySelectorAll("#assistant-demo-readings .fw-bold")].map(heading => heading.textContent);

        expect(headings[0]).toMatch(/^Fake, .*: reading\.\.\.$/);
        expect(headings[1]).toMatch(/: failed$/);
        expect(headings[2]).toMatch(/: 0 suggestion\(s\)$/);
        expect(container.querySelector(".text-danger")!.textContent).toBe("The cross-check failed (502).");
    });

    it("shows each finding with the boxes it names, in words", () => {
        const { container } = mount({
            readings: [reading({
                findings: [
                    { fieldKeys: ["f3", "f1"], message: "Clear weather, but the narrative says rain." },
                    { fieldKeys: [], message: "The narrative is short." },
                    { fieldKeys: ["f9"], message: "A made-up box." }
                ]
            })]
        });
        const findings = [...container.querySelectorAll("#assistant-demo-readings .mt-2:not(details)")].map(finding => finding.textContent);

        expect(findings).toEqual([
            "Clear weather, but the narrative says rain.Crash · Conditions › Weather; Unit 1 · Vehicle › Make",
            "The narrative is short.The report as a whole",
            "A made-up box.f9, a box the report doesn't have"
        ]);
    });

    it("lists only the filled boxes it was sent, out of how many, and the transcript as sent", () => {
        const { container } = mount({ readings: [reading({ findings: [] })] });
        const [sent, json] = container.querySelectorAll("details");

        expect(sent.querySelector("summary")!.textContent).toBe("Sent 2 filled of 3 boxes");
        expect([...sent.querySelectorAll("tr")].map(row => row.textContent)).toEqual(["f1Unit 1 · Vehicle › MakeFord", "f3Crash · Conditions › WeatherClear"]);
        expect(JSON.parse(json.querySelector("code")!.textContent!)).toEqual(transcript);
    });
});
