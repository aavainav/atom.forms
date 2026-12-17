import { describe, expect, it } from "vitest";

import { IViolationListDefinition } from "../../src/models/violation-list-definition";
import { ViolationList } from "../../src/models/violation-list";
import { toViolations, IViolation } from "../../src/models/violation";

const definition: IViolationListDefinition = { id: "sc-s438:violation", load: () => Promise.resolve([]) };

const violations: ReadonlyArray<IViolation> = [
    { id: "speeding", code: "56-5-1520", description: "Speeding", category: "Speed", statute: "56-5-1520", fine: 81.25, points: 2 },
    { id: "dui", code: "56-5-2930", description: "Driving under the influence", category: "Impaired", statute: "56-5-2930" },
    { id: "no-license", code: "56-1-20", description: "Driving without a licence", category: "Licence", statute: "56-1-20" },
    { id: "work-zone-speeding", code: "56-5-1535", description: "Speeding in a work zone", category: "Speed", statute: "56-5-1535" },
    { id: "sidewalk-parking", code: "LOC-1", description: "Parking on a sidewalk", isLocalOrdinance: true }
];

function list(rows: ReadonlyArray<IViolation> = violations): ViolationList {
    return new ViolationList(definition, rows);
}

describe("ViolationList", () => {
    describe("getViolations", () => {
        it("answers every violation in the list", () => {
            expect(list().getViolations()).toHaveLength(5);
        });
    });

    describe("findByCode", () => {
        it("finds a violation by its code", () => {
            expect(list().findByCode("56-5-1520")?.description).toBe("Speeding");
        });

        it("answers undefined for a code it does not hold", () => {
            expect(list().findByCode("99-9-9999")).toBeUndefined();
        });

        it("answers undefined for a blank code rather than matching something", () => {
            expect(list().findByCode("")).toBeUndefined();
        });

        /** A legacy code list carries genuine duplicates, and the earlier one is where a linear search would stop. */
        it("answers the first match when a code repeats", () => {
            const duplicated = list([
                { id: "a-first", code: "A", description: "First" },
                { id: "a-second", code: "A", description: "Second" }
            ]);

            expect(duplicated.findByCode("A")?.description).toBe("First");
        });
    });

    describe("findMatch", () => {
        /** As the S438 list files a statute that covers several charges, each under the statute as its code. */
        const offenses = list([
            { id: "first", code: "02-17-0030", description: "Failure to file; 1st offense", statute: "02-17-0030" },
            { id: "second", code: "02-17-0030", description: "Failure to file; 2nd offense", statute: "02-17-0030" },
            { id: "speeding", code: "56-05-1520(G)(1)", description: "Speeding; 10 mph or less over", statute: "56-05-1520(G)(1)" }
        ]);

        /** A crash writes a statute as the officer types it, not as the citation's list pads it. */
        it("finds a statute however its parts are padded, cased or separated", () => {
            expect(offenses.findMatch("56-5-1520(g)(1)")?.id).toBe("speeding");
            expect(offenses.findMatch("56 05 1520 G 1")?.id).toBe("speeding");
        });

        it("finds a violation by its code when the list gives no statute", () => {
            expect(list().findMatch("loc-1")?.id).toBe("sidewalk-parking");
        });

        /** The statute alone names the charge, and the citation prints the list's own description. */
        it("takes the only violation with the statute whatever description the report wrote", () => {
            expect(list().findMatch("56-5-2930", "DUI")?.id).toBe("dui");
            expect(list().findMatch("56-5-2930")?.id).toBe("dui");
        });

        it("tells a statute's charges apart by description, ignoring case and spacing", () => {
            expect(offenses.findMatch("2-17-30", "  failure to FILE; 2nd offense ")?.id).toBe("second");
        });

        /** Guessing among them could put the wrong charge on a citation. */
        it("answers undefined when several violations share the statute and none is described", () => {
            expect(offenses.findMatch("02-17-0030")).toBeUndefined();
            expect(offenses.findMatch("02-17-0030", "Failure to file")).toBeUndefined();
        });

        /** A description alone is no ground for a charge. */
        it("answers undefined for a statute the list does not hold, even when a description matches", () => {
            expect(list().findMatch("99-9-9999", "Speeding")).toBeUndefined();
        });

        it("answers undefined for a blank statute rather than matching something", () => {
            expect(list().findMatch("", "Speeding")).toBeUndefined();
        });
    });

    describe("getCategories", () => {
        it("answers the distinct categories in alphabetical order", () => {
            expect(list().getCategories()).toEqual(["Impaired", "Licence", "Speed"]);
        });

        /** A list carrying no categories is one the selector cannot offer a category filter for. */
        it("answers nothing for a list that files nothing under a category", () => {
            expect(list([{ id: "a", code: "A", description: "First" }]).getCategories()).toEqual([]);
        });

        it("leaves out a violation that carries no category of its own", () => {
            expect(list().getCategories()).not.toContain(undefined);
            expect(list().getCategories()).toHaveLength(3);
        });

        it("answers the same way however many times it is asked", () => {
            const built = list();

            expect(built.getCategories()).toEqual(built.getCategories());
        });
    });

    describe("search", () => {
        /** This is what the selector shows before anything has been typed. */
        it("answers the whole list for an empty term and no category", () => {
            expect(list().search("")).toHaveLength(5);
            expect(list().search("   ")).toHaveLength(5);
        });

        it("matches on description, ignoring case", () => {
            expect(list().search("speeding").map(violation => violation.code))
                .toEqual(["56-5-1520", "56-5-1535"]);
        });

        it("matches on code", () => {
            expect(list().search("56-1-20").map(violation => violation.description))
                .toEqual(["Driving without a licence"]);
        });

        it("answers nothing when the term matches neither code, statute nor description", () => {
            expect(list().search("aeroplane")).toHaveLength(0);
        });

        /** An officer typing a section number wants that charge first. */
        it("puts matches whose code starts with the term ahead of the rest", () => {
            const ranked = list([
                { id: "mentions", code: "999", description: "Mentions 56-5 in the text" },
                { id: "speeding", code: "56-5-1520", description: "Speeding" }
            ]);

            expect(ranked.search("56-5").map(violation => violation.code)).toEqual(["56-5-1520", "999"]);
        });

        it("treats a statute prefix the same way as a code prefix", () => {
            const ranked = list([
                { id: "b", code: "B", description: "Mentions 12-34 in the text" },
                { id: "a", code: "A", description: "Something else", statute: "12-34" }
            ]);

            expect(ranked.search("12-34").map(violation => violation.code)).toEqual(["A", "B"]);
        });

        it("narrows to a category when one is named", () => {
            expect(list().search("", "Speed").map(violation => violation.code))
                .toEqual(["56-5-1520", "56-5-1535"]);
        });

        /** The category narrows before the term, so the ordering the term produces is the ordering that comes back. */
        it("applies the category before the term", () => {
            expect(list().search("speeding", "Speed")).toHaveLength(2);
            expect(list().search("speeding", "Licence")).toHaveLength(0);
        });

        it("answers nothing for a category the list does not use", () => {
            expect(list().search("", "Aviation")).toHaveLength(0);
        });
    });
});

describe("toViolations", () => {
    it("expands a minimal row into a violation", () => {
        expect(toViolations([["id-a", "A", "Speeding"]])).toEqual([{ id: "id-a", code: "A", description: "Speeding" }]);
    });

    it("expands a full row into every field", () => {
        expect(toViolations([["id-a", "A", "Speeding", "Speed", "56-5-1520", 81.25, 2, false, true]])).toEqual([{
            id: "id-a",
            code: "A",
            description: "Speeding",
            category: "Speed",
            statute: "56-5-1520",
            fine: 81.25,
            points: 2,
            isLocalOrdinance: false,
            requiresCourtAppearance: true
        }]);
    });

    /** An absent field is left off, so generated and hand-registered rows answer alike. */
    it("leaves an absent field off entirely rather than setting it undefined", () => {
        const [violation] = toViolations([["id-a", "A", "Speeding"]]);

        expect("fine" in violation).toBe(false);
        expect("category" in violation).toBe(false);
        expect(Object.keys(violation)).toEqual(["id", "code", "description"]);
    });

    /** A gap before a later field is held open with an undefined, which must not become a key either. */
    it("keeps a held-open gap off the violation while carrying the field after it", () => {
        const [violation] = toViolations([["id-a", "A", "Speeding", undefined, undefined, 81.25]]);

        expect(violation.fine).toBe(81.25);
        expect("category" in violation).toBe(false);
        expect("statute" in violation).toBe(false);
    });

    it("keeps a false flag, which is not the same as an absent one", () => {
        const [violation] = toViolations([["id-a", "A", "Speeding", undefined, undefined, undefined, undefined, false]]);

        expect(violation.isLocalOrdinance).toBe(false);
        expect("isLocalOrdinance" in violation).toBe(true);
    });

    it("expands an empty set of rows to an empty list", () => {
        expect(toViolations([])).toEqual([]);
    });
});
