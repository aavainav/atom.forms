// kept free of React, so the setup file can load it without loading react-dom ahead of a test's own hoisted globals
const mounted: Array<() => void> = [];

/** Remembers how to take something down, once, for the next `unmountAll`. */
export function track(unmount: () => void): () => void {
    let isMounted = true;

    const once = (): void => {
        if (isMounted) {
            isMounted = false;
            unmount();
        }
    };

    mounted.push(once);
    return once;
}

/** Takes down everything still mounted, and clears anything else a test left in the document. The setup file calls it after every test. */
export function unmountAll(): void {
    mounted.splice(0).forEach(unmount => unmount());

    if (typeof document !== "undefined") {
        document.body.innerHTML = "";
    }
}
