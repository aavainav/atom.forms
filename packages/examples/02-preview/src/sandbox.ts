import * as zod from "zod";

/** Defines what the page tells the page framing it: it is `waiting` for code, the code `ran` to its end, or an `error` stopped it. */
export interface ISandboxMessage {
    /** What went wrong, for an `error`. */
    readonly message?: string;
    /** What happened. */
    readonly type: "error" | "ran" | "waiting";
}

/** What code run in main.tsx's place may import: a loader for each module, by the name it is imported under. */
export type SandboxModules = Readonly<Record<string, () => Promise<object>>>;

/** What the page framing this one sends to run: `{ type: "run", code }`, main.tsx as edited, compiled to plain JavaScript that loads what it imports with `require`. */
const runMessageSchema = zod.object({
    code: zod.string(),
    type: zod.literal("run")
});

/** A `require` in the compiled code, and the name it asks for. */
const requirePattern = /\brequire\((["'])(.+?)\1\)/g;

/** Makes an async function from its parameters' names and its body: the code runs as one, so it may await at its top level, as main.tsx does. */
const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...parameters: string[]) => (...values: unknown[]) => Promise<unknown>;

/** Tells the page framing this one what happened, if that page is from this page's own origin. */
function post(message: ISandboxMessage): void {
    window.parent.postMessage(message, window.location.origin);
}

/** Tells the framing page what went wrong. */
function report(error: unknown): void {
    post({ message: String(error), type: "error" });
}

/** The names given, each in quotes, as a list. */
function toList(names: string[]): string {
    return names.map(name => `"${name}"`).join(", ");
}

/** Loads what the code imports, then runs it, answering each `require` with the module loaded under its name. */
async function run(code: string, modules: SandboxModules): Promise<void> {
    const names = [...new Set(Array.from(code.matchAll(requirePattern), match => match[2]))];
    const missing = names.filter(name => !Object.hasOwn(modules, name));
    if (missing.length > 0) {
        throw new Error(`The preview has nothing to import as ${toList(missing)}. It has ${toList(Object.keys(modules))}.`);
    }

    // marked as ES modules, so a default import, compiled to `require`, gets the module's default export, not the whole module
    const loaded = new Map(await Promise.all(names.map(async name => [name, { ...(await modules[name]()), __esModule: true }] as const)));
    const answer = (name: string): object => {
        const module = loaded.get(name);
        if (!module) {
            throw new Error(`The preview has nothing to import as "${name}".`);
        }

        return module;
    };

    await new AsyncFunction("require", "exports", code)(answer, {});
}

/** Whether the page was opened as a sandbox, for the page framing it to run code in: `index.html?sandbox`. */
export function isSandbox(): boolean {
    return new URLSearchParams(window.location.search).has("sandbox");
}

/** Runs, in place of main.tsx, the code the page framing this one sends. It tells that page it is `waiting`, runs the first `run` that page sends, and tells it the code `ran`, or the `error` that stopped it, including one thrown after it ran (a component that throws as it draws). Answers a function that stops listening. */
export function runSandbox(modules: SandboxModules): () => void {
    const onMessage = (event: MessageEvent): void => {
        const message = runMessageSchema.safeParse(event.data);
        // only the framing page runs code here, and only from this page's own origin: a site elsewhere framing this
        // page could otherwise run what it liked on this origin
        if (event.source === window.parent && event.origin === window.location.origin && message.success) {
            window.removeEventListener("message", onMessage);
            run(message.data.code, modules).then(() => post({ type: "ran" }), report);
        }
    };
    const onError = (event: ErrorEvent): void => report(event.error ?? event.message);
    const onRejection = (event: PromiseRejectionEvent): void => report(event.reason);

    window.addEventListener("message", onMessage);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    post({ type: "waiting" });

    return () => {
        window.removeEventListener("message", onMessage);
        window.removeEventListener("error", onError);
        window.removeEventListener("unhandledrejection", onRejection);
    };
}
