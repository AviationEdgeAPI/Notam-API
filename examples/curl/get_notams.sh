#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Prints the API's JSON response. A no-record result is a JSON object with HTTP 200.
set -euo pipefail

if (( $# < 2 || $# > 4 )); then
  echo 'Usage: get_notams.sh <icao|iata|location> <code> [date_from] [date_to]' >&2
  exit 1
fi
if [[ -z "${AVIATION_EDGE_API_KEY:-}" || "$AVIATION_EDGE_API_KEY" == 'API_KEY' ]]; then
  echo 'Set AVIATION_EDGE_API_KEY to your own subscription key.' >&2
  exit 1
fi

case "$1" in
  icao|iata|location) ;;
  *) echo 'Choose icao, iata or location.' >&2; exit 1 ;;
esac
[[ "$2" =~ ^[[:alnum:]]+$ ]] || { echo 'Provide one location code.' >&2; exit 1; }

args=(--data-urlencode "$1=$2")
if (( $# >= 3 )); then
  [[ "$3" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || { echo 'Use YYYY-MM-DD.' >&2; exit 1; }
  args+=(--data-urlencode "date_from=$3")
fi
if (( $# == 4 )); then
  [[ "$4" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || { echo 'Use YYYY-MM-DD.' >&2; exit 1; }
  [[ "$3" > "$4" ]] && { echo 'date_from must not be later than date_to.' >&2; exit 1; }
  args+=(--data-urlencode "date_to=$4")
fi

# Read the credential via stdin instead of passing its value in the command arguments.
printf '%s' "$AVIATION_EDGE_API_KEY" | curl --silent --show-error --fail --max-time 30 --get \
  --header 'Accept: application/json' \
  --data-urlencode 'key@-' "${args[@]}" \
  'https://aviation-edge.com/v2/public/notams'
printf '\n'
