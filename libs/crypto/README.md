# @bemoje/crypto

Encryption, decryption, and string hashing utilities built on the Web Crypto API (`globalThis.crypto`), so they run in node and in the browser. Everything but `strHashToStringDJB2` is async.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**decrypt**](./src/decrypt.ts): Decrypts what `encrypt` returned. Built on the Web Crypto API, so it runs in node and in a browser. It also decrypts what `encrypt` returned before it sealed its data: hex from the first character, the IV (32 characters) and then the data, AES-256-CBC. Of that format a wrong key is not always noticed: now and then the result is a string of garbage and no error.
- [**encrypt**](./src/encrypt.ts): Encrypts a string with AES-256-GCM, which also seals it: `decrypt` throws for a wrong key and for data that was changed. The key is derived from `privateKey` with PBKDF2 (100k iterations) and a salt of its own for each call. Built on the Web Crypto API, so it runs in node and in a browser.
- [**strHashToString**](./src/strHashToString.ts): Hashes a string, read as UTF-8, with the Web Crypto API, and writes the hash as a string.
- [**strHashToStringDJB2**](./src/strHashToStringDJB2.ts): Hashes a string using the DJB2 algorithm, returning a numeric hash value: an unsigned 32-bit integer.
- [**strHashToUint32Array**](./src/strHashToUint32Array.ts): Hashes a string, read as UTF-8, with the Web Crypto API, into unsigned 32-bit integers: each four bytes of the hash are one integer, in the byte order of the platform (little-endian on nearly all).
- [**strHashToUint8Array**](./src/strHashToUint8Array.ts): Hashes a string, read as UTF-8, into its bytes with the Web Crypto API.

Types:

- [**TCryptoAlgorithm**](./src/types/TCryptoAlgorithm.ts): A hash algorithm that the `strHash*` functions take: the ones the Web Crypto API has, by the name node's crypto module gives them or by their Web Crypto name.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/crypto
```

## Usage

### Encrypt & Decrypt

AES-256-GCM encryption with PBKDF2 key derivation. The data is sealed: `decrypt` throws for a wrong key and for data that was changed.

```ts
import { encrypt, decrypt } from '@bemoje/crypto'

const secret = 'my-private-key'
const encrypted = await encrypt(secret, 'Hello, World!')
// => 'gcm:7f3a...c8b2' (then in hex: salt, IV, authentication tag, data)

await decrypt(secret, encrypted)
// => 'Hello, World!'
```

### String Hashing

The algorithms are `sha1`, `sha256`, `sha384` and `sha512` (or `SHA-1`, `SHA-256`, `SHA-384`, `SHA-512`).

```ts
import { strHashToString, strHashToUint8Array, strHashToUint32Array, strHashToStringDJB2 } from '@bemoje/crypto'

// SHA-256 hash as hex string
await strHashToString('hello', 'sha256', 'hex')
// => '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'

// SHA-256 hash as base64 (the default)
await strHashToString('hello', 'sha256', 'base64')
// => 'LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ='

// The bytes of the hash, for binary operations
const bytes = await strHashToUint8Array('hello', 'sha256')

// The hash as unsigned 32-bit integers
const ints = await strHashToUint32Array('hello')

// Fast DJB2 hash (non-cryptographic, synchronous)
strHashToStringDJB2('hello')
// => 261238937
```
