---
'@bemoje/devkit': major
---

`devkit` without words prints its help; it opened the prompt. The prompt, where a command is chosen and its arguments and options are filled in, is behind the new option `-i, --interactive`. After a command it offers the commands below that one (`devkit tasks -i`), and after a command without subcommands it starts at that command's arguments (`devkit build-lib -i`). A command that has both an action and subcommands can be chosen (`reports repo-details`), and Enter with no command chosen ends the prompt, where it crashed.
