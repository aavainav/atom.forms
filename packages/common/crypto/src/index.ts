/** A value as it is kept: encrypted, with the IV it was encrypted with. */
interface ISealed {
    /** The encrypted value, in base64. */
    readonly data: string;
    /** The initialization vector, new for every seal, in base64. */
    readonly iv: string;
    /** The shape of what is kept, for reading one back. */
    readonly version: 1;
}

/** Decodes base64 into bytes. */
function fromBase64(text: string): Uint8Array<ArrayBuffer> {
    return Uint8Array.from(atob(text), character => character.charCodeAt(0));
}

/** Encodes bytes as base64, a byte at a time, since a large value is too many arguments to spread. */
function toBase64(bytes: Uint8Array): string {
    let binary = "";

    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }

    return btoa(binary);
}

/** Imports raw key bytes as an AES-GCM key that cannot be exported, so script cannot read its bytes back out. */
export function importKey(bytes: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
    return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["decrypt", "encrypt"]);
}

/** Decrypts text `sealJson` made; nothing when it was sealed under another key, altered since, or is of a shape this does not know. */
export async function openJson<T>(text: string, key: CryptoKey): Promise<T | undefined> {
    try {
        const sealed = JSON.parse(text) as ISealed;

        if (sealed.version !== 1) {
            return undefined;
        }

        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(sealed.iv) }, key, fromBase64(sealed.data));
        // the caller says what it sealed; AES-GCM has already refused anything not sealed under this key
        return JSON.parse(new TextDecoder().decode(plain)) as T;
    } catch {
        return undefined;
    }
}

/** Encrypts a value with AES-GCM under the key given, with a fresh IV, as text to keep. */
export async function sealJson<T>(value: T, key: CryptoKey): Promise<string> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(value)));
    const sealed: ISealed = { data: toBase64(new Uint8Array(data)), iv: toBase64(iv), version: 1 };

    return JSON.stringify(sealed);
}
