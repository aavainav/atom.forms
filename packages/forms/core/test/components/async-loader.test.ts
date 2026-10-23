// @vitest-environment jsdom
import { act, createElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement, settle } from "@common/testing";

import FAsyncLoader from "../../src/components/async-loader/async-loader";
import { IAsyncLoaderController } from "../../src/components/async-loader/async-loader";

/** Node's process, as far as hearing an unhandled rejection goes; the test types leave Node's own out. */
interface INodeProcess {
    off(event: "unhandledRejection", listener: (reason: unknown, promise: Promise<unknown>) => void): void;
    on(event: "unhandledRejection", listener: (reason: unknown, promise: Promise<unknown>) => void): void;
}

/** The process the tests run in, which hears a rejection nothing caught. */
interface INodeGlobal {
    readonly process: INodeProcess;
}

const nodeProcess = (globalThis as typeof globalThis & INodeGlobal).process;

interface IMountOptions {
    readonly children?: (result: string, controller: IAsyncLoaderController) => ReactNode;
    readonly error?: (error: unknown, controller: IAsyncLoaderController) => ReactNode;
    readonly loading?: ReactNode;
    readonly onInitialized?: (controller: IAsyncLoaderController) => void;
    readonly op: () => Promise<any>;
}

function mount(options: IMountOptions) {
    const loader = (op = options.op) => createElement(FAsyncLoader<string>, {
        error: options.error,
        loading: options.loading,
        op,
        onInitialized: options.onInitialized,
        children: options.children ?? ((result: string) => createElement("p", undefined, result))
    });

    const mounted = mountElement(loader());

    return { container: mounted.container, render: (op?: () => Promise<any>): void => mounted.render(loader(op)) };
}

describe("FAsyncLoader", () => {
    it("shows a loading indicator while the operation is running", () => {
        const { container } = mount({ op: () => new Promise(() => undefined) });

        expect(container.querySelector(".spinner-border")).not.toBeNull();
    });

    it("shows the loading content it is given in place of the indicator", () => {
        const { container } = mount({ loading: createElement("i", { id: "custom-loading" }), op: () => new Promise(() => undefined) });

        expect(container.querySelector("#custom-loading")).not.toBeNull();
        expect(container.querySelector(".spinner-border")).toBeNull();
    });

    it("renders its children with the result once the operation resolves", async () => {
        const { container } = mount({ op: async () => "Dana" });

        await settle();

        expect(container.querySelector("p")!.textContent).toBe("Dana");
        expect(container.querySelector(".spinner-border")).toBeNull();
    });

    it("hands its children a controller that says it is no longer loading", async () => {
        let controller: IAsyncLoaderController | undefined;
        mount({ children: (result, given) => { controller = given; return createElement("p", undefined, result); }, op: async () => "Dana" });

        await settle();

        expect(controller!.isLoading).toBe(false);
    });

    it("renders nothing of its children when the operation resolves to nothing", async () => {
        const { container } = mount({ op: async () => undefined });

        await settle();

        expect(container.querySelector("p")).toBeNull();
        expect(container.querySelector(".spinner-border")).toBeNull();
    });

    it("runs the operation once when it mounts, and not again when it is rendered again", async () => {
        const op = vi.fn(async () => "Dana");
        const { render } = mount({ op });

        await settle();
        render(op);
        await settle();

        expect(op).toHaveBeenCalledTimes(1);
    });

    it("tells its owner it is ready, giving it the controller", async () => {
        const onInitialized = vi.fn();
        mount({ onInitialized, op: async () => "Dana" });

        await settle();

        expect(onInitialized).toHaveBeenCalledTimes(1);
        expect(onInitialized.mock.calls[0][0]).toEqual(expect.objectContaining({ reload: expect.any(Function) }));
    });

    it("runs the operation again, and shows the new result, when it is told to reload", async () => {
        let count = 0;
        let controller: IAsyncLoaderController | undefined;
        const { container } = mount({ onInitialized: given => { controller = given; }, op: async () => `Result ${++count}` });

        await settle();
        expect(container.querySelector("p")!.textContent).toBe("Result 1");

        act(() => controller!.reload());
        expect(controller!.isLoading).toBe(true);

        await settle();
        expect(container.querySelector("p")!.textContent).toBe("Result 2");
    });

    describe("when the operation fails", () => {
        /** Shows the failure's words, and a button that tries again through the controller. */
        const error = (failure: unknown, controller: IAsyncLoaderController) => createElement("div", { id: "failed" },
            createElement("span", undefined, failure instanceof Error ? failure.message : "no reason"),
            createElement("button", { onClick: () => controller.reload() }, "Try again"));

        it("shows what it is given for a failure, with the error", async () => {
            const { container } = mount({ error, op: async () => { throw new Error("The host is unreachable."); } });

            await settle();

            expect(container.querySelector("#failed span")!.textContent).toBe("The host is unreachable.");
            expect(container.querySelector(".spinner-border")).toBeNull();
        });

        it("counts a rejection with no error as a failure all the same", async () => {
            const { container } = mount({ error, op: () => Promise.reject(undefined) });

            await settle();

            expect(container.querySelector("#failed span")!.textContent).toBe("no reason");
        });

        it("runs the operation again on reload, and shows the result once it succeeds", async () => {
            let attempts = 0;
            const { container } = mount({ error, op: async () => { if (++attempts === 1) { throw new Error("offline"); } return "Dana"; } });
            await settle();

            act(() => container.querySelector<HTMLButtonElement>("#failed button")!.click());
            await settle();

            expect(container.querySelector("#failed")).toBeNull();
            expect(container.querySelector("p")!.textContent).toBe("Dana");
        });

        it("renders nothing, leaving the failure uncaught as before, without anywhere to show it", async () => {
            const unhandled = vi.fn();
            nodeProcess.on("unhandledRejection", unhandled);

            try {
                const { container } = mount({ op: async () => { throw new Error("offline"); } });
                await settle();
                await new Promise(resolve => setTimeout(resolve, 0));

                expect(container.querySelector("p")).toBeNull();
                expect(unhandled).toHaveBeenCalledWith(expect.objectContaining({ message: "offline" }), expect.anything());
            } finally {
                nodeProcess.off("unhandledRejection", unhandled);
            }
        });
    });
});
