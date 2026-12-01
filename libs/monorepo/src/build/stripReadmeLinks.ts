/**
 * The README of a lib as it is published: a bold link (`[**name**](./src/name.ts)`) becomes the bold name alone,
 * because the files it links to are not in the published package.
 */
export function stripReadmeLinks(markdown: string): string {
  return markdown.replaceAll(/\[(\*\*.+?\*\*)\]\([^)]+\)/g, '$1')
}
