/** A media query list answering `matches` for `query`, which never changes; jsdom has no `matchMedia` of its own. */
export function fakeMediaQueryList(query: string, matches: boolean): MediaQueryList {
    return {
        matches,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        addListener: () => undefined,
        dispatchEvent: () => false,
        removeEventListener: () => undefined,
        removeListener: () => undefined
    };
}
