# Sourced by the gates, as `source "$(dirname "$0")/flags.sh" "$@"`. It takes the flags of the gate:
# `-q` or `--quiet` makes `held <command>` keep what the command prints on stdout, and print it only when the command
# fails; without it `held` only runs the command. What goes to stderr is never held.
# `--no-color` makes everything the gate runs print plain, on a terminal too.
# `--debug` sets `$debug`, which the gate puts after `yarn dk run`: every step prints in full what it holds.

quiet=false
no_color=false
debug=
for arg in "$@"; do
  case "$arg" in
    -q | --quiet) quiet=true ;;
    --no-color) no_color=true ;;
    --debug) debug=--debug ;;
    *)
      echo "usage: yarn $(basename "$0" .sh) [-q | --quiet] [--no-color] [--debug]" >&2
      exit 2
      ;;
  esac
done

if $no_color; then
  export NO_COLOR=1
  unset FORCE_COLOR
fi

# Held, stdout is a file and the tools print no color: when it is a terminal, they are asked for color, so that a
# failure reads well, unless the environment says itself whether to color
color=()
if $quiet && [ -t 1 ] && [ -z "${FORCE_COLOR-}${NO_COLOR-}${NODE_DISABLE_COLORS-}" ] && [ "${TERM-}" != dumb ]; then
  color=(env FORCE_COLOR=1)
fi

if $quiet; then
  held_log=$(mktemp)
  trap 'rm -f "$held_log"' EXIT
fi

held() {
  if ! $quiet; then
    "$@"
    return
  fi
  local code=0
  ${color[@]+"${color[@]}"} "$@" >"$held_log" || code=$?
  if [ "$code" -ne 0 ]; then
    cat "$held_log"
    exit "$code"
  fi
}
