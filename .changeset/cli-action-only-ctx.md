---
'@bemoje/cli': minor
---

`Command.setAction(fn, { onlyCtx: true })` gives the action the context of the run alone, in place of the arguments, the options and the context: `.setAction((ctx) => run(ctx.opts), { onlyCtx: true })`.
