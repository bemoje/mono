---
'@bemoje/crypto': major
---

`encrypt` now seals what it encrypts (AES-256-GCM, where it was AES-256-CBC), and `decrypt` throws for a wrong key and for data that was changed, every time. Before, about one decryption in 260 with a wrong key returned a string of garbage and no error, and changed data was not noticed at all.

- What `encrypt` returns has a new form: `gcm:`, then in hex a salt (32 characters), the IV (24), the authentication tag (32) and the data. It was the IV (32 characters) and the data. An earlier version of this package cannot decrypt it.
- `decrypt` still decrypts what an earlier version encrypted, which it knows by the missing `gcm:`. For that data a wrong key is still not always noticed: encrypt it again to seal it.
- The key is derived with a salt of its own for each call, where every call used the same one.
- `decrypt` says what is wrong: `Could not decrypt: the key is wrong, or the data was changed`, or `Could not decrypt: this is not something that encrypt() returned`.
