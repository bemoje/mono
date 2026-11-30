import strip from 'strip-comments'

export function stripComments(content: string) {
  return (
    strip(content)
      // remove newlines
      .replaceAll(/\r*\n/g, ' ')
      // remove consecutive whitespace
      .replaceAll(/\s+/g, ' ')
      // remove trailing commas
      .replace(/,\s*}/, ' }')
      // Normalize spaces around commas
      .replaceAll(/\s*,\s*/g, ', ')
      // remove consecutive whitespace
      .replaceAll(/\s+/g, ' ')
      // remove leading and trailing whitespace
      .trim()
  )
}
