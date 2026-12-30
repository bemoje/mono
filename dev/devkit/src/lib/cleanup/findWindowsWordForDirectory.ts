import type { RepoText } from './RepoText'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { getRepoTags } from '../../repo/config/getRepoTags'
import { indexTags } from '@bemoje/tags/indexTags'

// From parts, so that the guard passes itself
const WORD = ['fol', 'der'].join('')
// Not where another word holds its letters
const USE = new RegExp(`(?<!scaf)${WORD}`, 'i')
// Alone in a code span: a Markdown file names the word there, without using it
const MENTION = new RegExp(`\`${WORD}\``, 'gi')

/**
 * Where the repo says the Windows word for a directory: each path that holds it, and each line of a text, as the path
 * and the line number. What the repo config frees of the rules of wording is not looked into.
 */
export function findWindowsWordForDirectory(files: readonly RepoText[]): string[] {
  const paths = files.map(({ file }) => {
    return file
  })
  const checked = new Set(filesTagged(indexTags(getRepoTags().tags, paths), '!wordingExempt'))
  return files
    .filter(({ file }) => {
      return checked.has(file)
    })
    .flatMap(findPlaces)
}

function findPlaces({ file, text = '' }: RepoText): string[] {
  const isMarkdown = /\.mdx?$/i.test(file)
  const inText = text.split('\n').flatMap((line, index) => {
    const used = isMarkdown ? line.replace(MENTION, '') : line
    return USE.test(used) ? [`${file}:${index + 1}`] : []
  })
  return USE.test(file) ? [file, ...inText] : inText
}
