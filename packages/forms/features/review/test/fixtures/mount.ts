import { act } from "react";

/** Finds the button with exactly this text. */
export function findButton(container: ParentNode, text: string): HTMLButtonElement | undefined {
    return Array.from(container.querySelectorAll("button")).find(button => button.textContent === text);
}

/** Clicks an element the way a user would, letting React settle. */
export function click(element: HTMLElement | undefined): void {
    if (!element) {
        throw new Error("There is nothing there to click.");
    }

    act(() => element.click());
}

/** Types into a text area the way a user would; React ignores a value set straight on the element. */
export function type(element: HTMLTextAreaElement | null, value: string): void {
    if (!element) {
        throw new Error("There is nothing there to type into.");
    }

    const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;

    act(() => {
        setValue.call(element, value);
        element.dispatchEvent(new Event("input", { bubbles: true }));
    });
}
