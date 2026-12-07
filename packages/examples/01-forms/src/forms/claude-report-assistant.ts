import { ICrossCheckFinding, IReportAssistant } from "@forms/report-viewer";

/** What the sandbox's endpoint answers. */
interface ICrossCheckResponse {
    /** What the assistant found. */
    readonly findings: ReadonlyArray<ICrossCheckFinding>;
}

/** The host's assistant, asking Claude through the sandbox's dev server; the browser never holds the key. */
export function createClaudeReportAssistant(): IReportAssistant {
    return {
        crossCheck: async transcript => {
            const response = await fetch("/api/cross-check", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(transcript)
            });

            if (!response.ok) {
                throw new Error(`The cross-check failed (${response.status}).`);
            }

            const body: ICrossCheckResponse = await response.json();
            return body.findings;
        }
    };
}
