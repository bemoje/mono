---
'@bemoje/crypto': major
---

The `str` prefix of the hash functions is gone, and no old name is left as an alias. Only the names change.

- `strHashToString`: `hashToString`.
- `strHashToStringDJB2`: `hashToUint32DJB2`, as it returns a number.
- `strHashToUint32Array`: `hashToUint32Array`.
- `strHashToUint8Array`: `hashToUint8Array`.
