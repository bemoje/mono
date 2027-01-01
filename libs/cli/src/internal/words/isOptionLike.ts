/** Whether a word of argv reads as an option (`-x`, `--xyz`, `--`), and not as a value such as `-`, `-3` or `-2.5` */
export function isOptionLike(word: string): boolean {
  return word.startsWith('-') && word !== '-' && !/^-(\d+\.?\d*|\.\d+)$/.test(word)
}
