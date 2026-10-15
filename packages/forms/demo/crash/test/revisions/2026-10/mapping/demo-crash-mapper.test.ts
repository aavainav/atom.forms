import { describe, expect, it } from "vitest";

import { DemoCrashMapper } from "../../../../src/revisions/2026-10/mapping/demo-crash-mapper";
import { data } from "../fixtures/data";
import { createForm } from "../fixtures/form";

const mapper = new DemoCrashMapper();

describe("DemoCrashMapper, Rev. 10/2026", () => {
    it("returns every field it was given", async () => {
        expect(mapper.extract(await mapper.populate(await createForm(), { data }))).toEqual(data);
    });

    it("survives a second trip unchanged", async () => {
        const once = mapper.extract(await mapper.populate(await createForm(), { data }));

        expect(mapper.extract(await mapper.populate(await createForm(), { data: once }))).toEqual(once);
    });
});
