# @bemoje/crypto

Encryption, decryption, and string hashing utilities built on Node.js `crypto`.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START -->

- [**decrypt**](./src/decrypt.ts): Decrypts what `encrypt` returned. It also decrypts what `encrypt` returned before it sealed its data: hex from the first character, the IV (32 characters) and then the data, AES-256-CBC. Of that format a wrong key is not always noticed: about one time in 260 the result is a string of garbage and no error.
- [**encrypt**](./src/encrypt.ts): Encrypts a string with AES-256-GCM, which also seals it: `decrypt` throws for a wrong key and for data that was changed. The key is derived from `privateKey` with PBKDF2 (100k iterations) and a salt of its own for each call.
- [**strHashToBuffer**](./src/strHashToBuffer.ts): Hash a string into a buffer with a given algorithm
- [**strHashToString**](./src/strHashToString.ts): Hash a string into a buffer with a given algorithm
- [**strHashToStringDJB2**](./src/strHashToStringDJB2.ts): Hashes a string using the DJB2 algorithm, returning a numeric hash value.
- [**strHashToUint32Array**](./src/strHashToUint32Array.ts): Hash a string into an array of unsigned 32-bit integers.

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
const encrypted = encrypt(secret, 'Hello, World!')
// => 'gcm:7f3a...c8b2' (then in hex: salt, IV, authentication tag, data)

decrypt(secret, encrypted)
// => 'Hello, World!'
```

### String Hashing

```ts
import { strHashToString, strHashToBuffer, strHashToStringDJB2 } from '@bemoje/crypto'

// SHA-256 hash as hex string
strHashToString('hello', 'sha256', 'hex')
// => '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'

// SHA-256 hash as base64
strHashToString('hello', 'sha256', 'base64')
// => 'LPJNul+wow4m6DsqxbninhsWHowMvUarIdUoR...'

// Hash to Buffer for binary operations
const buf = strHashToBuffer('hello', 'sha256')

// Fast DJB2 hash (non-cryptographic)
strHashToStringDJB2('hello')
// => 261238937
```
