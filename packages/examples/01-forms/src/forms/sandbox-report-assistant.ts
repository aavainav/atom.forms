import { EventEmitter, IEvent } from "@common/event-emitter";
import { ICrossCheckFinding, IReportAssistant, IReportTranscript } from "@forms/report-viewer";

import { createClaudeReportAssistant } from "./claude-report-assistant";
import { createFakeReportAssistant } from "./fake-report-assistant";

/** Which of the sandbox's assistants reads a report. */
export type SandboxAssistantKind = "claude" | "fake";

/** One reading, as the host saw it: raised as it is sent, and again as it ends. */
export interface IAssistantReading {
    /** When it was sent. */
    readonly at: number;
    /** Why it failed; none unless it did. */
    readonly error?: string;
    /** What came back; none while it reads, or when it failed. */
    readonly findings?: ReadonlyArray<ICrossCheckFinding>;
    /** Tells readings apart, so the second raise replaces the first. */
    readonly id: number;
    /** Which assistant read it. */
    readonly kind: SandboxAssistantKind;
    /** What the host sent. */
    readonly transcript: IReportTranscript;
}

/** The sandbox's one assistant: the fake or Claude, switchable while the app runs, saying what each reading was sent and answered. */
export class SandboxReportAssistant implements IReportAssistant {
    private readonly assistants: Record<SandboxAssistantKind, IReportAssistant> = { claude: createClaudeReportAssistant(), fake: createFakeReportAssistant() };
    private nextId = 0;
    private readonly reading = new EventEmitter<IAssistantReading>("sandbox-assistant-reading");

    constructor(private _kind: SandboxAssistantKind) {
    }

    get kind(): SandboxAssistantKind { return this._kind; }
    get onReading(): IEvent<IAssistantReading> { return this.reading.event; }

    async crossCheck(transcript: IReportTranscript): Promise<ReadonlyArray<ICrossCheckFinding>> {
        const sent: IAssistantReading = { at: Date.now(), id: ++this.nextId, kind: this._kind, transcript };
        void this.reading.emit(sent);

        try {
            const findings = await this.assistants[sent.kind].crossCheck(transcript);
            void this.reading.emit({ ...sent, findings });
            return findings;
        }
        catch (error) {
            void this.reading.emit({ ...sent, error: error instanceof Error ? error.message : String(error) });
            throw error;
        }
    }

    /** Has the next reading done by the one named. */
    use(kind: SandboxAssistantKind): void {
        this._kind = kind;
    }
}
