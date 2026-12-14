#!/usr/bin/env bash
# Use a clean Pi profile. Do not start a model or change the user's settings.
set -euo pipefail
root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
jq -n --arg root "$root" '{packages: [$root]}' > "$tmp/settings.json"
printf '%s\n' '{"type":"get_commands"}' |
  pi --agent-dir "$tmp" --offline --no-mcp --no-session --no-approve --mode rpc |
  jq -es '
    [ .[] | select(.command == "get_commands" and .success) |
      .data.commands[] | select(.sourceInfo.origin == "package") |
      select(.name | test("^(skill:(c-cpp|secure-c|portable-c)|c-cpp-setup|c-cpp-install|c-cpp-check|c-cpp-review|arduino-check)$")) |
      .name ] | sort == ["arduino-check","c-cpp-check","c-cpp-install","c-cpp-review","c-cpp-setup","skill:c-cpp","skill:portable-c","skill:secure-c"]
  '
refs="$root/skills/secure-c/references"
awk -F " " '/^\| [A-Z]+[0-9]+-C / {print $2}' "$refs/index.md" | sort -u > "$tmp/ids"
test "$(wc -l < "$tmp/ids")" -eq 181
while read -r id; do test -s "$refs/cert/$id.md"; done < "$tmp/ids"
for doc in "$root"/{README,QUICKSTART,CONTRIBUTING,SECURITY,examples/lab/README}.md "$root"/skills/*/SKILL.md "$root"/skills/c-cpp/{checks,offline,verification,testing,benchmarks,advanced,agents}.md; do
  while read -r link; do
    target=${link:2:-1}
    [[ "$target" == https://* ]] && continue
    test -s "${doc%/*}/$target" || { echo "Missing local reference: $doc -> $target" >&2; exit 1; }
  done < <(grep -oE '\]\([^)]+\)' "$doc")
done
echo "PASS: eight Pi commands, local guide links and 181 CERT entries"

printf '%s\n' 'int main(void) { return 0; }' > "$tmp/good.c"
printf '%s\n' 'struct Base { virtual void run(); }; struct Child : Base { void run(); };' > "$tmp/override.cpp"
printf '%s\n' 'void f(bool ok) { if (ok) return; }' > "$tmp/braces.cpp"
printf '%s\n' 'int status(); void f() { (void)status(); }' > "$tmp/discard.cpp"
printf '%s\n' 'int status(void); void test(void) { status(); }' > "$tmp/ignored.c"
printf '%s\n' 'unsigned test(unsigned n) { return n == 0U ? 0U : test(n - 1U); }' > "$tmp/cycle.cpp"
expect_error() {
  if clang-tidy "$tmp/$1" -- "-std=$2" > "$tmp/result" 2>&1; then
    echo "Unexpected pass: $1" >&2
    exit 1
  fi
  grep -Fq "$3" "$tmp/result" && grep -Fq -- "-warnings-as-errors" "$tmp/result" || {
    head -20 "$tmp/result" >&2
    exit 1
  }
}
for variant in "" "-arduino" "-safety-critical"; do
  cp "$root/skills/c-cpp/clang-tidy$variant.yaml" "$tmp/.clang-tidy"
  clang-tidy --config-file="$tmp/.clang-tidy" --verify-config
  clang-tidy "$tmp/good.c" -- -std=c11
  expect_error ignored.c c11 bugprone-unused-return-value
  expect_error cycle.cpp c++17 misc-no-recursion
  case "$variant" in
    "") expect_error override.cpp c++17 modernize-use-override ;;
    -arduino) expect_error braces.cpp c++17 readability-braces-around-statements ;;
    -safety-critical) expect_error discard.cpp c++17 bugprone-unused-return-value ;;
  esac
done
echo "PASS: all three project profiles, automatic discovery and negative tests"
