import Anthropic from "@anthropic-ai/sdk";
import { IncomingMessage, ServerResponse } from "node:http";
import { Plugin } from "vite";
import { ICrossCheckFinding, IReportTranscript } from "@forms/report-viewer";

/** What the model is asked to answer with. */
interface ICrossCheckAnswer {
    /** What it found; empty for a clean report. */
    readonly findings: ReadonlyArray<ICrossCheckFinding>;
}

const instructions = `You read traffic crash reports for a police supervisor reviewing one an officer has submitted.
The form's own rules have already checked that required boxes are filled and codes are valid; don't repeat that.
Look for what rules can't catch: boxes that contradict each other or the narrative, times, light and weather that don't fit together, a person or unit counted in one place and missing in another, a value plausible in format but implausible for this crash.
Each box is given as { key, label, location, value }; a blank box's value is "".
Point each finding at the keys of the boxes it is about, the main one first, or none when it is about the report as a whole.
Write each message in a sentence or two, plainly, for the supervisor: what looks wrong and why.
Report only what a careful supervisor would want to check; an empty list is a good answer for a clean report.`;

const answerSchema = {
    type: "object",
    properties: {
        findings: {
            type: "array",
            items: {
                type: "object",
                properties: {
                    fieldKeys: { type: "array", items: { type: "string" } },
                    message: { type: "string" }
                },
                required: ["fieldKeys", "message"],
                additionalProperties: false
            }
        }
    },
    required: ["findings"],
    additionalProperties: false
};

/** Serves POST /api/cross-check on the dev server: a report's transcript in, Claude's findings out. The credentials stay in this process. */
export function crossCheckPlugin(): Plugin {
    let client: Anthropic | undefined;

    async function crossCheck(transcript: IReportTranscript): Promise<ReadonlyArray<ICrossCheckFinding>> {
        // made on first use, so the dev server starts without credentials
        client ??= new Anthropic();
        const stream = client.messages.stream({
            model: "claude-opus-5-5",
            max_tokens: 16000,
            thinking: { type: "adaptive" },
            output_config: { format: { type: "json_schema", schema: answerSchema } },
            system: instructions,
            messages: [{ role: "user", content: JSON.stringify(transcript) }]
        });
        const message = await stream.finalMessage();

        if (message.stop_reason !== "end_turn") {
            throw new Error(`The model stopped early: ${message.stop_reason}.`);
        }

        // thinking comes first; the answer is the text
        const text = message.content.find((block): block is Anthropic.TextBlock => block.type === "text");

        if (!text) {
            throw new Error("The model gave no answer.");
        }

        const answer: ICrossCheckAnswer = JSON.parse(text.text);
        return answer.findings;
    }

    async function handle(request: IncomingMessage, response: ServerResponse, next: () => void, log: (message: string) => void): Promise<void> {
        if (request.method !== "POST") {
            next();
            return;
        }

        try {
            const findings = await crossCheck(JSON.parse(await readBody(request)));
            send(response, 200, { findings });
        }
        catch (error) {
            log(`cross-check failed: ${error instanceof Error ? error.message : String(error)}`);
            send(response, 502, { error: "The assistant couldn't read the report." });
        }
    }

    return {
        name: "sandbox-cross-check",
        configureServer: server => {
            server.middlewares.use("/api/cross-check", (request, response, next) => void handle(request, response, next, message => server.config.logger.error(message)));
        }
    };
}

async function readBody(request: IncomingMessage): Promise<string> {
    const chunks: Buffer[] = [];

    for await (const chunk of request) {
        chunks.push(chunk);
    }

    return Buffer.concat(chunks).toString("utf8");
}

function send(response: ServerResponse, status: number, body: object): void {
    response.statusCode = status;
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify(body));
}
