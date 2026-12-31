---
'@bemoje/spreadsheet': minor
---

Breaking: `A1ToColRow`, `colRowToA1`, `colToLetter` and `letterToCol` take `{ zeroIndexed: true }` in place of a `true` as their second argument: `colToLetter(0, { zeroIndexed: true })`.
