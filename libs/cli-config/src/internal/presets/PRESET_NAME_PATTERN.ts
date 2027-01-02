/**
 * The names that a preset can have. Whitespace would end the name on a command line, and a dash at the start would make
 * it an option. The name `'__proto__'` is not allowed, because a key of that name is lost when the presets of several
 * commands are put together.
 */
export const PRESET_NAME_PATTERN = '^(?!__proto__$)[^\\s-]\\S*$'
