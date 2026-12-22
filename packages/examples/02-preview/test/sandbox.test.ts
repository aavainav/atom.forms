import { afterEach, describe, expect, it, Mock, MockInstance, vi } from "vitest";

import { isSandbox, runSandbox, SandboxModules } from "../src/sandbox";

/** Defines a page running as a sandbox: what it told the page framing it, and what the code it ran recorded. */
interface ISandbox {
    /** The page's `postMessage` to the page framing it; under test the page is unframed, and so its own parent. */
    readonly posted: MockInstance<Window["postMessage"]>;
    /** What the code run passed to `record`, from its `./record` import. */
    readonly recorded: Mock<(value: unknown) => void>;
}

/** Code, as sucrase compiles it, that records the value given. */
function recording(value: number): string {
    return `var _record = require('./record');\n_record.record(${value});`;
}

/** Sends the page a message: from the page framing it, on this page's own origin, unless told otherwise. */
function send(data: unknown, source: MessageEventSource | null = window.parent, origin = window.location.origin): void {
    window.dispatchEvent(new MessageEvent("message", { data, origin, source }));
}

/** Sends the page code to run. */
function sendCode(code: string): void {
    send({ code, type: "run" });
}

/** Lets everything the page set going finish: every promise settles before a timer fires. */
function flush(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve));
}

describe("runSandbox", () => {
    let stop = (): void => undefined;

    /** Runs the page as a sandbox whose code may import `./record`, and the modules given. */
    function startSandbox(modules: SandboxModules = {}): ISandbox {
        const recorded = vi.fn<(value: unknown) => void>();
        const posted = vi.spyOn(window.parent, "postMessage").mockImplementation(() => undefined);
        stop = runSandbox({ "./record": async () => ({ record: recorded }), ...modules });

        return { posted, recorded };
    }

    afterEach(() => {
        stop();
        window.history.replaceState(null, "", "/");
    });

    it("is a sandbox only when its address says so", () => {
        expect(isSandbox()).toBe(false);

        window.history.replaceState(null, "", "/?sandbox&theme=dark");

        expect(isSandbox()).toBe(true);
    });

    it("tells the framing page it is waiting for code, on this page's own origin", () => {
        const { posted } = startSandbox();

        expect(posted).toHaveBeenCalledWith({ type: "waiting" }, window.location.origin);
    });

    it("runs the code sent, with what it imports, and tells the framing page it ran", async () => {
        const { posted, recorded } = startSandbox({ "./answer": async () => ({ answer: 42 }) });

        sendCode("var _record = require('./record'); var _answer = require('./answer');\n_record.record(_answer.answer);");

        await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ type: "ran" }, window.location.origin));
        expect(recorded).toHaveBeenCalledWith(42);
    });

    it("lets the code await at its top level, as main.tsx does", async () => {
        const { posted, recorded } = startSandbox();

        sendCode("var _record = require('./record');\nconst value = await Promise.resolve(\"awaited\");\n_record.record(value);");

        await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ type: "ran" }, window.location.origin));
        expect(recorded).toHaveBeenCalledWith("awaited");
    });

    it("answers a default import with the module's default export", async () => {
        const { posted, recorded } = startSandbox({ "./greeting": async () => ({ default: "hello" }) });

        sendCode([
            "function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }",
            "var _record = require('./record'); var _greeting = require('./greeting'); var _greeting2 = _interopRequireDefault(_greeting);",
            "_record.record(_greeting2.default);"
        ].join("\n"));

        await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ type: "ran" }, window.location.origin));
        expect(recorded).toHaveBeenCalledWith("hello");
    });

    it("tells the framing page of an import it has nothing for, naming what it has, and runs none of the code", async () => {
        const { posted, recorded } = startSandbox();

        sendCode(`var _lodash = require('lodash');\n${recording(1)}`);

        const message = "Error: The preview has nothing to import as \"lodash\". It has \"./record\".";
        await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ message, type: "error" }, window.location.origin));
        expect(recorded).not.toHaveBeenCalled();
    });

    it("tells the framing page what the code threw, and what goes wrong after it ran", async () => {
        const { posted } = startSandbox();

        sendCode("throw new Error(\"broken\");");
        await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ message: "Error: broken", type: "error" }, window.location.origin));

        window.dispatchEvent(new ErrorEvent("error", { error: new TypeError("drawn wrong") }));
        expect(posted).toHaveBeenCalledWith({ message: "TypeError: drawn wrong", type: "error" }, window.location.origin);
    });

    it("passes over code from another window or another origin, and a message that isn't code", async () => {
        const { recorded } = startSandbox();

        send({ code: recording(1), type: "run" }, null);
        send({ code: recording(1), type: "run" }, window.parent, "https://elsewhere.example");
        send({ type: "run" });
        send(recording(1));
        await flush();

        expect(recorded).not.toHaveBeenCalled();
    });

    it("runs only the first code sent", async () => {
        const { posted, recorded } = startSandbox();

        sendCode(recording(1));
        sendCode(recording(2));

        await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ type: "ran" }, window.location.origin));
        await flush();
        expect(recorded.mock.calls).toEqual([[1]]);
    });

    it("runs nothing once told to stop", async () => {
        const { recorded } = startSandbox();

        stop();
        sendCode(recording(1));
        await flush();

        expect(recorded).not.toHaveBeenCalled();
    });
});
