---
'@bemoje/bfind': major
---

Moved from the tsmono repo, and built on the libs of this repo and commander:

- `bfind config` opens the config file in a text editor (`--path` prints where it is), in place of the config commands of the old CLI. A change to what is indexed deletes the index. Settings of the old CLI are not carried over.
- The drives indexed by default on Windows are found without `wmic`, which newer Windows no longer has.
