/** A key as a host's `getKey` hands one over, written out whole, since jsdom has no crypto to make one; nothing here decrypts with it. */
export const cryptoKey: CryptoKey = { algorithm: { name: "AES-GCM" }, extractable: false, type: "secret", usages: ["decrypt", "encrypt"] };
