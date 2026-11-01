import { afterEach } from "vitest";

import { fakeMediaQueryList } from "./media-query";
import { unmountAll } from "./mounted";

// React warns about updates outside act unless it is told it is under test
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// jsdom has no matchMedia, so every query goes unmatched, as on a desktop; a test playing a phone stubs one that matches
if (typeof window !== "undefined") {
    window.matchMedia = query => fakeMediaQueryList(query, false);
}

afterEach(() => unmountAll());
