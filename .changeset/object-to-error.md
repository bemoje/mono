---
'@bemoje/object': minor
---

`toError`, from `@bemoje/node`: the thrown value as an Error. An Error as it is; any other value as the `cause` of a new Error with its text as the message, `'Unknown error occurred.'` for `null`, `undefined` and `''` (`0` is `'0'`). It has no type parameter. An Error of another realm is returned as it is where the runtime has `Error.isError` (not Safari or Bun), and it never throws itself (a value with no prototype, a revoked Proxy).
