import type { CompletionSetup } from './CompletionSetup'
import { unquoteBashWord } from './unquoteBashWord'

// The words go to the program as its arguments, and a candidate comes back
// percent-encoded, to be quoted as the word at the cursor is: neither is ever
// read as code. A \${ of bash is written with a backslash: the template would
// take it for its own
const SCRIPT = String.raw`function __FUNCTION__ {
  local rest=\${COMP_LINE-\${COMP_WORDS[*]}} word before index current token prefix text char
  local words=() quoted="'\\''" bang="\"'!'\""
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
  current=\${words[\${#words[@]} - 1]}
  # Only the piece at the cursor is replaced, not what is before it in the word
  token=\${COMP_WORDS[COMP_CWORD]}
  [[ -n \${token//[=:]/} ]] || token=
  prefix=\${current%"$token"}
  COMPREPLY=()
  while IFS=$'\t' read -r text word; do
    printf -v text '%b' "\${text//\%/\\x}"
    text=\${text#"$prefix"}
    case $token in
      \'*) text=\${text//\'/"$quoted"} ;;
      \"*)
        for char in '\' '"' '$' '${'`'}'; do text=\${text//"$char"/"\\$char"}; done
        text=\${text//'!'/"$bang"}
        ;;
      *) printf -v text '%q' "$text" ;;
    esac
    COMPREPLY+=("$text")
  done < <(command __PROGRAM__ completion candidates --at-tab bash -- "\${words[@]:1}" 2> /dev/null)
}
complete -o default -F __FUNCTION__ -- __NAMES__`.replaceAll(String.raw`\${`, '${')

/** Completion in bash. */
export const BASH_COMPLETION: Readonly<CompletionSetup> = {
  title: 'bash',
  profile: '~/.bashrc',
  profileLine: (name) => {
    return `command -v ${name} >/dev/null && eval "$(${name} completion bash)"`
  },
  script: (names) => {
    const functionName = `_${names[0].replaceAll(/\W/g, '_')}_completion`
    return SCRIPT.replaceAll('__FUNCTION__', functionName)
      .replace('__PROGRAM__', () => {
        return quote(names[0])
      })
      .replace('__NAMES__', () => {
        return names.map(quote).join(' ')
      })
  },
  wordsOf: (handed) => {
    // after the --
    return handed.slice(1).map(unquoteBashWord)
  },
}

function quote(name: string): string {
  return `'${name.replaceAll("'", `'\\''`)}'`
}
