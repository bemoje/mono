---
'@bemoje/cli': major
---

`Command` has no protected members any more: a subclass can use only what is public. 22 types that only typed the parameters of `addOption`, `addArgument` and `addCommand`, or what these return, are no longer exported:

- `OptionOptions`, `BooleanOptionOptions`, `OptionalOptionOptions`, `OptionalVariadicOptionOptions`, `RequiredOptionOptions`, `RequiredVariadicOptionOptions`
- `ArgumentOptions`, `OptionalArgumentOptions`, `OptionalArgumentOptionsWithDefaultValue`, `OptionalVariadicArgumentOptions`, `RequiredArgumentOptions`, `RequiredVariadicArgumentOptions`
- `ArgumentUsage`, `OptionalArgumentUsage`, `OptionalVariadicArgumentUsage`, `RequiredArgumentUsage`, `RequiredVariadicArgumentUsage`, `AllowedArgumentUsage`
- `AllowedSubcommandName`, `SubcommandNameOf`, `InferAddOptionResult`, `InferAddedArgumentType`

`takingCommand()` of `Help` is `effectiveCommand()`.
