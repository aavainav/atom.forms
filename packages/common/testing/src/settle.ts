import { act } from "react";

/** Lets pending work -- promises, effects, a lazy component arriving -- finish, inside act. */
export async function settle(): Promise<void> {
    await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
    });
}

/** Settles until the check passes, failing with the message when it hasn't by the deadline, then lets what that change set off finish -- a list the arriving panel loads, say; for what arrives at no fixed moment. */
export async function waitFor(check: () => boolean, message = "Waited, and it never happened.", timeout = 1000): Promise<void> {
    const deadline = Date.now() + timeout;

    while (!check()) {
        if (Date.now() > deadline) {
            throw new Error(message);
        }

        // a macrotask, so a timer or a lazy import queued behind the promises gets its turn
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
    }

    // what passed the check usually starts work of its own, which should land inside act too
    await settle();
}
