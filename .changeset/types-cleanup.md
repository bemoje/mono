---
'@bemoje/types': major
---

- `StringKeyOf` is `ObjectKey`: a key that `Object.keys` gives. A number key is there as its string; it was left out. It gives the keys of each member of a union.
- New `ObjectValue`: a value that `Object.values` gives.
- `ObjectEntry` has the number keys too, as their strings, and gives the pairs of each member of a union, not only those of the keys they share.
- `EntryOf` is gone: use `ObjectEntry`. `EntryOf` let any key go with any value, and gave a number and a symbol key as they are.
- `AllKeys` and `CommonKeys` give the keys as `Object.keys` does: a number key as its string, no symbol key. They take a readonly array, and are `string[]` where no key is known, as for `[]`. `CommonKeys` has an optional key that every object has, which it left out.
