# `@common/crypto`

Encrypts what is kept on a device, through the browser's Web Crypto (which Node has too). One file. Not a shrub
module -- plain TypeScript, no service, no module.ts. Package dependencies: none.

Used by `@forms/report-viewer`, which encrypts every session snapshot before a host keeps it, and open to a host
for anything else it keeps on a device.

## Exports

| Export | What it is |
| --- | --- |
| `sealJson<T>(value, key)` | Encrypts a JSON value with AES-GCM under `key`, with a fresh random 12-byte IV, and answers the text to keep: `{ data, iv, version: 1 }`, base64. |
| `openJson<T>(text, key)` | Decrypts what `sealJson` made. Answers nothing -- never throws -- for text sealed under another key, altered since (AES-GCM authenticates what it decrypts), of another `version`, or not JSON. The caller says what `T` it sealed. |
| `importKey(bytes)` | Imports raw key bytes as an AES-GCM key that cannot be exported, so script cannot read its bytes back out. |

## The key is the whole point

Encryption only protects against whoever lacks the key, so **never keep the key beside what it seals**. The intended
key comes from the host's server after sign-in and is held in memory; revoking it there makes every copy on a lost
device unreadable. A key kept in the same browser storage protects nothing.

## Tests

`yarn test` runs [test/crypto.test.ts](test/crypto.test.ts) under `node`: a value opens as it was sealed, nothing of
it is readable sealed, the same value seals differently each time, another key or an altered byte opens nothing, and
an imported key cannot be exported.
