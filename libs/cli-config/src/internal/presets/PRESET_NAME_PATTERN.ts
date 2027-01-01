// no whitespace in it, and not - first, which would read as an option. What
// loads a config drops the key __proto__
export const PRESET_NAME_PATTERN = '^(?!__proto__$)[^\\s-]\\S*$'
