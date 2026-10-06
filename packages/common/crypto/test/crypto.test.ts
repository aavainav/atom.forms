import { describe, expect, it } from "vitest";

import { importKey, openJson, sealJson } from "../src";

interface IStub {
    readonly name: string;
    readonly licence: string;
}

const value: IStub = { licence: "D1234567", name: "Dana Whitfield" };

/** A fresh key, of random bytes, as a server would hand one out. */
function newKey(): Promise<CryptoKey> {
    return importKey(crypto.getRandomValues(new Uint8Array(32)));
}

describe("@common/crypto", () => {
    it("opens what it sealed, as it was", async () => {
        const key = await newKey();

        expect(await openJson<IStub>(await sealJson(value, key), key)).toEqual(value);
    });

    it("keeps nothing of the value readable", async () => {
        const sealed = await sealJson(value, await newKey());

        expect(sealed).not.toContain("Dana");
        expect(sealed).not.toContain("D1234567");
        expect(sealed).not.toContain("licence");
    });

    it("seals the same value differently each time, with a fresh IV", async () => {
        const key = await newKey();

        expect(await sealJson(value, key)).not.toBe(await sealJson(value, key));
    });

    it("opens nothing sealed under another key", async () => {
        expect(await openJson(await sealJson(value, await newKey()), await newKey())).toBeUndefined();
    });

    it("opens nothing altered since it was sealed", async () => {
        const key = await newKey();
        const sealed = JSON.parse(await sealJson(value, key)) as { data: string };
        // a different first character, so the ciphertext differs by at least one byte
        const first = sealed.data.startsWith("A") ? "B" : "A";
        const altered = JSON.stringify({ ...sealed, data: `${first}${sealed.data.slice(1)}` });

        expect(await openJson(altered, key)).toBeUndefined();
    });

    it.each([
        ["another version", JSON.stringify({ data: "", iv: "", version: 2 })],
        ["text that is not JSON", "not json"]
    ])("opens nothing of %s", async (_, text) => {
        expect(await openJson(text, await newKey())).toBeUndefined();
    });

    it("imports a key that cannot be exported", async () => {
        const key = await newKey();

        expect(key.extractable).toBe(false);
        await expect(crypto.subtle.exportKey("raw", key)).rejects.toThrow();
    });
});
