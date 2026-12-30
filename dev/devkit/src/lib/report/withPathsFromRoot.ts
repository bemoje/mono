/** A text with each absolute path of the checkout as one from its root, so that it names no folder of the machine. */
export function withPathsFromRoot(
  text: string,
  /** The root of the checkout. */
  root: string
): string {
  const folders = root.split(/[\\/]+/).map((name) => {
    return RegExp.escape(name)
  })
  return text.replaceAll(new RegExp(`${folders.join(String.raw`[\\/]+`)}[\\\\/]+`, 'gi'), '')
}
