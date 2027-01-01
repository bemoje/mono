/** The function of bash that runs bfind and adds the command line it is handed to the history. */
export const BASH_WRAPPER = String.raw`function bfind {
  local file line status=0 trapped
  file=$(command mktemp) || { command bfind "$@"; return; }
  # A trap keeps an interrupt from ending this function before the file is deleted
  trapped=$(trap -p INT)
  [[ -n $trapped ]] || trapped='trap - INT'
  trap : INT
  BFIND_COMMAND_FILE=$file BFIND_SHELL=bash command bfind "$@" || status=$?
  line=$(< "$file") || :
  command rm -f -- "$file"
  eval "$trapped"
  if [[ -n $line && -o history ]]; then
    # With the history on, history -s takes out the command that was typed. Turned on again, a history with nothing
    # added yet is read from its file once more, if there is one
    local HISTFILE= 2> /dev/null || :
    set +o history
    history -s "$line"
    set -o history
  fi
  return "$status"
}`
