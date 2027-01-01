// what leaves an extension out, before one that has no dot of its own
const BEFORE_BARE_EXTENSION = /^!*(?=[^!.])/

/** An extension with its dot, after each `!` that leaves it out: `'!json'` gives `'!.json'`. */
export function dottedExtension(written: string): string {
  return written.replace(BEFORE_BARE_EXTENSION, '$&.')
}
