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
 * and the line number. Of what the repo config frees of the rules of wording, the path is read and the text is not.
 */
export function findWindowsWordForDirectory(files: readonly RepoText[]): string[] {
  const paths = files.map(({ file }) => {
    return file
  })
  const checked = new Set(filesTagged(indexTags(getRepoTags().tags, paths), '!wordingExempt'))
  return files.flatMap(({ file, text = '' }) => {
    const inPath = USE.test(file) ? [file] : []
    return checked.has(file) ? [...inPath, ...findLines(file, text)] : inPath
  })
}

function findLines(file: string, text: string): string[] {
  const isMarkdown = /\.mdx?$/i.test(file)
  return text.split('\n').flatMap((line, index) => {
    const used = isMarkdown ? dropMentions(line) : line
    return USE.test(used) ? [`${file}:${index + 1}`] : []
  })
}

// A code span that holds only the word names it, without using it
function dropMentions(line: string): string {
  return line.replaceAll(MARKDOWN_PART, (part, _backticks, code?: string) => {
    return code?.toLowerCase() === WORD ? ' ' : part
  })
}
