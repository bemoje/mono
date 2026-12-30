---
'@bemoje/node': minor
---

- `isTerminalColorSupported` returns a boolean, decided as node's `styleText` decides it: no color in a pipe or a file, and `FORCE_COLOR=1` keeps it. It no longer sets anything: `initColorSettings` turns the colors on or off.
- `getColorEnv`: what to add to the environment of a child whose output is captured and then printed, so that it colors exactly while this process does.
- `formatTableForTerminal` with `noBorders` leaves no blank lines where color is off.
