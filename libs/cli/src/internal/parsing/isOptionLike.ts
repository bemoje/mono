/**
 * Whether an item of argv looks like an option (`-x`, `--xyz`, `--`), and not like a value such as `-`, `-3` or `-2.5`.
 */
export function isOptionLike(item: string): boolean {
  return item.startsWith('-') && item !== '-' && !/^-(\d+\.?\d*|\.\d+)$/.test(item)
}
