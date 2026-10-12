import { afterEach } from "vitest";

import { unmountAll } from "./mounted";

// React warns about updates outside act unless it is told it is under test
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => unmountAll());
