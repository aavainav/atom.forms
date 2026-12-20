import { vi } from "vitest";
import { ICrossCheckFinding, IReportAssistant, IReportTranscript } from "@forms/feature-review";

/** Stands in for the host's assistant, which calls a model: it answers the findings it is given, keeping each transcript it is sent. */
export function fakeAssistant(findings: ReadonlyArray<ICrossCheckFinding> = []) {
    const crossCheck = vi.fn<(transcript: IReportTranscript) => Promise<ReadonlyArray<ICrossCheckFinding>>>(async () => findings);
    const assistant: IReportAssistant = { crossCheck };

    return { assistant, crossCheck };
}
