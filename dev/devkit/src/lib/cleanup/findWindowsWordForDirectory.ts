import type { RepoText } from './RepoText'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { getRepoTags } from '../../repo/config/getRepoTags'
import { indexTags } from '@bemoje/tags/indexTags'

// From parts, so that the guard passes itself
const WORD = ['fol', 'der'].join('')
// Not where another word holds its letters
const USE = new RegExp(`(?<!scaf)${WORD}`, 'i')
// An escaped character, a code span, or backticks that open none
const MARKDOWN_PART = /\\.|(`+)(?!`)(.*?)(?<!`)\1(?!`)|`+/g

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
    const used = isMarkdown ? dropMentions(line) : line
    return USE.test(used) ? [`${file}:${index + 1}`] : []
  })
  return USE.test(file) ? [file, ...inText] : inText
}

// A code span that holds only the word names it, without using it
function dropMentions(line: string): string {
  return line.replaceAll(MARKDOWN_PART, (part, _backticks, code?: string) => {
    return code?.toLowerCase() === WORD ? ' ' : part
  })
}
