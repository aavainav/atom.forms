import { ICrossCheckFinding, IReportAssistant } from "@forms/report-viewer";

/** A stand-in for the host's assistant: made-up suggestions on the report's own boxes, after a pause, with no model and no cost. */
export function createFakeReportAssistant(): IReportAssistant {
    return {
        crossCheck: async transcript => {
            // long enough to see the assistant's spinner
            await new Promise<void>(resolve => setTimeout(resolve, 1500));

            const filled = transcript.fields.filter(field => field.value !== "");
            const [first] = filled;
            const other = filled.find(field => field.location !== first?.location);
            const findings: ICrossCheckFinding[] = [];

            if (first) {
                findings.push({ fieldKeys: [first.key], message: `"${first.label}" reads "${first.value}". The fake assistant suggests checking it against the narrative.` });
            }

            if (first && other) {
                findings.push({ fieldKeys: [other.key, first.key], message: `"${other.label}" (${other.location}) and "${first.label}" (${first.location}) may not agree. The fake assistant suggests reading them together.` });
            }

            findings.push({ fieldKeys: [], message: `The fake assistant read ${filled.length} filled boxes. This note is on the report as a whole.` });
            return findings;
        }
    };
}
