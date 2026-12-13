#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
set -euo pipefail
exe=$(realpath "$1")
repo=$(realpath "$(dirname "$0")/..")
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
cp -R "$repo/tests/fixture/." "$work"
export CC=clang CXX=clang++
check() {
  local status=0
  "$exe" fuzz --project "$work" --json > "$work/result" || status=$?
  if [[ $status -ne $1 ]] || ! jq -e --arg state "$2" '
    .results[0].status == "PASS" and .results[-1].name == "FUZZ" and .results[-1].status == $state
  ' "$work/result" >/dev/null; then
    jq . "$work/result" >&2
    exit 1
  fi
  echo "PASS: expected FUZZ $2"
}
check 0 PASS
mv "$work/seeds/boundary.txt" "$work/input"
check 1 FAIL
mv "$work/input" "$work/seeds/boundary.txt"
printf '%s\n' 'file(CREATE_LINK "${CMAKE_SOURCE_DIR}/seeds" "${CMAKE_BINARY_DIR}/../new-seeds" SYMBOLIC)' >> "$work/CMakeLists.txt"
check 1 FAIL
diff -r "$repo/tests/fixture/seeds" "$work/seeds"
