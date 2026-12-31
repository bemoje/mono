# Sourced by the gates, as `source "$(dirname "$0")/flags.sh" "$@"`. It takes the flags of the gate:
# `--debug` sets `$debug`, which the gate puts after `yarn dk run`: every step prints in full what it holds.

debug=
for arg in "$@"; do
  case "$arg" in
    --debug) debug=--debug ;;
    *)
      echo "usage: yarn $(basename "$0" .sh) [--debug]" >&2
      exit 2
      ;;
  esac
done
