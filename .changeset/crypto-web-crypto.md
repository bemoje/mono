---
'@bemoje/crypto': major
---

The lib is built on the Web Crypto API (`globalThis.crypto`) and no longer on node's `crypto` module and `Buffer`: it runs in a browser too. That makes its functions async.

- `encrypt` and `decrypt` return a promise. What they write and read is the same, byte for byte: data encrypted before still decrypts, in both formats. A `decrypt` that fails rejects its promise, with the same two messages as before, also for the format from before `gcm:` (where node's own messages came through).
- `strHashToBuffer` is now `strHashToUint8Array`: it returns a promise of a `Uint8Array`, not a `Buffer`.
- `strHashToString` and `strHashToUint32Array` return a promise. Their results are the same.
- The hash algorithms are the ones Web Crypto has: `sha1`, `sha256`, `sha384` and `sha512` (or `SHA-1`, `SHA-256`, `SHA-384`, `SHA-512`). md5, sha224, sha3, ripemd, blake2 and the rest are gone, from the type `TCryptoAlgorithm` too: the promise is rejected with a message that names the four.
- `strHashToString` writes `hex`, `base64`, `base64url`, `latin1` and `binary`. The text encodings (`utf8`, `utf16le`, `ucs2`, `ascii`) are gone: a hash is not text.
- `strHashToStringDJB2` returns the DJB2 hash for every string: an unsigned 32-bit integer. It let the number grow past 32 bits, so for a string of more than about ten characters it returned another number, often a negative one (`'The quick brown fox'` gave -1748763400 and now gives 2546203896). Hashes of short strings are the same; a stored hash of a longer string no longer matches.
