#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
# Linux integration: use only copies of the small, reviewed examples.
set -euo pipefail
exe=$(realpath "$1")
repo=$(realpath "$(dirname "$0")/..")
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
cp -R "$repo/examples/lab/." "$work"
base="$repo/examples/lab/.c-cpp.json"
export CC=gcc CXX=g++

settings() {
  jq "$1" "$base" > "$work/.c-cpp.json"
}

# A failing tool, invalid settings or missing executable cannot stand in for
# a negative test: require the intended step to fail after successful setup.
check() {
  local expected=$1 step=$2 status=0
  shift 2
  "$exe" "$@" --project "$work" --json > "$work/result" || status=$?
  if [[ "$status" != "$expected" ]] || ! jq -e --arg name "$step" --argjson rc "$expected" '
    .ok == ($rc == 0) and
    ([.results[] | select(.name == $name) | .status] == [if $rc == 0 then "PASS" else "FAIL" end]) and
    all(.results[]; .name == $name or (.required | not) or .status == "PASS")
  ' "$work/result" >/dev/null; then
    jq . "$work/result" >&2
    exit 1
  fi
  echo "PASS: $* returned $expected at $step"
}

check 0 MEMCHECK memory
check 0 PROFILE profile
check 0 SIMULATE simulate
cp "$work/CMakeLists.txt" "$work/saved.cmake"
printf '\nset_property(TARGET button PROPERTY EXPORT_COMPILE_COMMANDS OFF)\n' >> "$work/CMakeLists.txt"
check 1 simulation simulate
mv "$work/saved.cmake" "$work/CMakeLists.txt"
check 0 MUTATION mutate
check 0 CBMC prove
cp "$work/button.h" "$work/saved.h"
printf '%s\n' 'static unsigned pressed(unsigned ticks) { return ticks > 128U; }' > "$work/button.h"
check 1 CBMC prove
mv "$work/saved.h" "$work/button.h"
CC=clang check 1 simulation simulate
check 0 FOCUS focus --file button.c
check 1 FOCUS focus --file proof.c
settings '.profile.expect = "wrong"'
check 1 PROFILE profile
settings '.proof.unwind = 1'
check 1 CBMC prove
settings '.mutation.mutant = "same"'
printf '\nadd_executable(same button.c)\n' >> "$work/CMakeLists.txt"
check 1 MUTATION mutate
printf '%s\n' '#include <stdio.h>' 'int main(void) {' \
  '  FILE *f = fopen("toggle", "a+");' '  if (!f) return 1;' \
  '  rewind(f); int first = fgetc(f) == EOF;' \
  '  if (fclose(f) != 0) return 1;' \
  '  if (first) { f = fopen("toggle", "w"); if (!f || fputs("1", f) < 0 || fclose(f)) return 1; }' \
  '  return puts(first ? "a" : "b") < 0;' '}' > "$work/unstable.c"
printf '\nadd_executable(unstable unstable.c)\n' >> "$work/CMakeLists.txt"
settings '.mutation.mutant = "unstable"'
check 1 MUTATION mutate

# Introduce faults only in a temporary test program, never in the project.
printf '%s\n' '#include <stdlib.h>' 'int main(void) {' \
  '  volatile unsigned char frame[4096];' '  frame[0] = 0;' \
  '  void *volatile p = malloc(16);' '  return p == NULL ? 1 : frame[0];' '}' > "$work/fault.c"
printf '\nadd_executable(fault fault.c)\n' >> "$work/CMakeLists.txt"
settings '.memory = "fault"'
check 1 MEMCHECK memory
grep -q "definitely lost" "$(jq -r '.results[-1].log' "$work/result")"
check 1 simulation simulate
grep -q "stack usage" "$(jq -r '.results[-1].log' "$work/result")"
