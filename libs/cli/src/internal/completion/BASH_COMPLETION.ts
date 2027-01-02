import type { CompletionSetup } from './CompletionSetup'
import os from 'node:os'
import path from 'node:path'
import { unquoteBashWord } from './unquoteBashWord'

// Argv goes to the program as its arguments, and a candidate comes back
// percent-encoded, to be quoted as the word at the cursor is. Neither is ever
// run as code. A \${ of bash is written with a backslash, as the template would
// take it for its own
const SCRIPT = String.raw`function __FUNCTION__ {
  # bash hands over what a candidate replaces: the word up to the cursor, from after its last = or : or an open quote
  local replaced=$2 line=\${COMP_LINE-\${COMP_WORDS[*]}} rest before index current prefix text word char
  local words=() quote= quoted="'\\''" bang="\"'!'\""
  rest=$line
  # bash cuts a word at = and : too: the pieces that touch are one word again
  for ((index = 0; index <= COMP_CWORD; index++)); do
    word=\${COMP_WORDS[index]}
    before=\${rest%%"$word"*}
    rest=\${rest#*"$word"}
    if ((index > 1)) && [[ -n $word && -z $before ]]; then
      words[\${#words[@]} - 1]+=$word
    else
      words+=("$word")
    fi
  done
  # What is after the cursor is not asked for
  current=\${words[\${#words[@]} - 1]}
  index=$((\${#line} - \${COMP_POINT-\${#line}} - \${#rest}))
  ((index <= 0 || index > \${#current})) || current=\${current:0:\${#current} - index}
  words[\${#words[@]} - 1]=$current
  # The quote that is open at the cursor, if any
  for ((index = 0; index < \${#current}; index++)); do
    char=\${current:index:1}
    case $quote$char in
      \\ | \"\\) ((++index)) ;;
      \' | \") quote=$char ;;
      \'\' | \"\") quote= ;;
    esac
  done
  prefix=\${current%"$quote$replaced"}
  COMPREPLY=()
  while IFS=$'\t' read -r text word; do
    printf -v text '%b' "\${text//\%/\\x}"
    # A word with a quote before what is replaced is left as it is typed
    [[ $text == "$prefix"* ]] || continue
    text=\${text#"$prefix"}
    case $quote in
      \') text=\${text//\'/"$quoted"} ;;
      \")
        for char in '\' '"' '$' '${'`'}'; do text=\${text//"$char"/"\\$char"}; done
        text=\${text//'!'/"$bang"}
        ;;
      *) printf -v text '%q' "$text" ;;
    esac
    if [[ -n $quote ]]; then
      # bash takes a quote that the text starts with for the open one, and closes none where it ends with one
      [[ $text != "$quote"* ]] || text=$quote$text
      [[ $text != *"$quote" ]] || text+=$quote
    fi
    COMPREPLY+=("$text")
  done < <(command -- __PROGRAM__ completion candidates --at-tab bash -- "\${words[@]:1}" 2> /dev/null)
}
complete -o default -F __FUNCTION__ -- __NAMES__`.replaceAll(String.raw`\${`, '${')

// bash reads such a name as one plain word, also without quotes
const PLAIN_NAME = /^\w[\w.-]*$/

const SPANS = new RegExp(
  [
    String.raw`\\[^]`,
    // a here-document goes on to the line that ends it
    String.raw`(?<!<)<<-?[ \t]*(['"]?)\\?([\w.-]+)\1(?![\w.-])[^]*?[\r\n]\t*\2(?![^\r\n])`,
    String.raw`(?<![^\s;|&()])#.*`,
    String.raw`\$'(?:\\[^]|[^\\'])*'`,
    "'[^']*'",
    String.raw`"(?:\\[^]|[^\\"])*"`,
  ].join('|'),
  'g'
)

/** What Tab completion does in bash. */
export const BASH_COMPLETION: Readonly<CompletionSetup> = {
  title: 'bash',
  profile: '~/.bashrc',
  findProfile: async () => {
    // HOME comes first, as in bash itself and in the bash of Git on Windows
    return path.join(process.env.HOME || os.homedir(), '.bashrc')
  },
  profileLines: (name, command) => {
    const program = PLAIN_NAME.test(name) ? name : quote(name)
    const bare = `eval "$(${program} ${command})"`
    return [`command -v ${program} >/dev/null && ${bare}`, bare]
  },
  spans: SPANS,
  unfinished: /(?:\\|(?:\||&&|[({]|(?:^|[\s;])(?:then|do|else|if|elif|while|until))[ \t]*)$/,
  loadCommand: (filepath) => {
    return `source ${filepath === undefined ? '~/.bashrc' : quote(filepath)}`
  },
  script: (names) => {
    const parts: Readonly<Record<string, string>> = {
      __FUNCTION__: `_${names[0].replaceAll(/\W/g, '_')}_completion`,
      __PROGRAM__: quote(names[0]),
      __NAMES__: names.map(quote).join(' '),
    }
    // all marks are replaced at once, as a name of the app may look like one of
    // them
    return SCRIPT.replaceAll(/__[A-Z]+__/g, (part) => {
      return parts[part]
    })
  },
  argvOf: (handed) => {
    // the first item is the `--` before argv
    return handed.slice(1).map(unquoteBashWord)
  },
}

function quote(text: string): string {
  return `'${text.replaceAll("'", `'\\''`)}'`
}
