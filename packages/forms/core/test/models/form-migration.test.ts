import { describe, expect, it } from "vitest";

import { PlateNumberMigration, PlateTypeMigration, plate, plateState, savedOn } from "../fixtures/edition-form";

describe("FormMigration", () => {
    describe("migrate", () => {
        it("stamps the report with the edition it moves to", async () => {
            const migrated = await new PlateTypeMigration().migrate(savedOn("2024-07", { plate: "ABC123", plateState: "SC" }));

            expect(migrated.version).toBe("2026-10");
        });

        it("keeps the step's report whole, so a key the step dropped stays dropped", async () => {
            const migrated = await new PlateTypeMigration().migrate(savedOn("2024-07", { plate: "ABC123", plateState: "SC" }));

            expect(migrated).toEqual(savedOn("2026-10", { plate: "ABC123" }));
            expect(migrated).not.toHaveProperty("plateState");
        });

        it("waits for a step that works asynchronously", async () => {
            const migrated = await new PlateNumberMigration().migrate(savedOn("2026-10", { plate: "ABC123", plateType: "PC" }));

            expect(migrated).toEqual(savedOn("2028-01", { plateNumber: "ABC123", plateType: "PC" }));
        });

        it("refuses a report saved on an edition other than the one it moves from", async () => {
            await expect(new PlateNumberMigration().migrate(savedOn("2024-07", { plate: "ABC123" })))
                .rejects.toThrowError("A step from 2026-10 cannot migrate a report on 2024-07.");
        });
    });

    describe("relocate", () => {
        it("leaves a field where it was unless the step moves it", () => {
            expect(new PlateTypeMigration().relocate(plate)).toBe(plate);
        });

        it("answers what the step says for a field it moves or drops", () => {
            expect(new PlateNumberMigration().relocate(plate)).toEqual({ ...plate, field: "plate-number" });
            expect(new PlateTypeMigration().relocate(plateState)).toBeUndefined();
        });
    });
});
