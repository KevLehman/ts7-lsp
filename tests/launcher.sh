#!/bin/sh
set -eu

launcher="$PWD/plugins/ts7-lsp/bin/ts7-lsp"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export CLAUDE_PROJECT_DIR="$tmp/my project"
bin="$CLAUDE_PROJECT_DIR/node_modules/.bin"
mkdir -p "$bin" "$tmp/node_modules/.bin" "$tmp/path"

compiler() {
	cat > "$1" <<SCRIPT
#!/bin/sh
if [ "\$1" = --version ]; then echo 'Version $2'; exit; fi
printf '%s|' "\$0" "\$@"
SCRIPT
	chmod +x "$1"
}

run() {
	PATH="$tmp/path" "$launcher" "$@"
}

compiler "$tmp/node_modules/.bin/tsc" 7.0.1
compiler "$tmp/path/tsc" 7.0.2
compiler "$bin/tsc" 5.9.3
if run > "$tmp/out" 2> "$tmp/err"; then
	echo "Launched an incompatible project compiler: $(cat "$tmp/out")" >&2
	exit 1
fi
test ! -s "$tmp/out"
grep -qF '5.9.3' "$tmp/err"

compiler "$bin/tsgo" 7.0.0-dev.1
test "$(run --check)" = "$bin/tsgo (Version 7.0.0-dev.1)"
test "$(run 'two words')" = "$bin/tsgo|--lsp|--stdio|two words|"

compiler "$bin/tsc" 7.0.2
test "$(run)" = "$bin/tsc|--lsp|--stdio|"
unset CLAUDE_PROJECT_DIR
cd "$tmp/my project"
test "$(run --check)" = "$bin/tsc (Version 7.0.2)"

cd "$tmp/path"
test "$(run)" = "$tmp/path/tsc|--lsp|--stdio|"
mv "$tmp/path/tsc" "$tmp/path/tsgo"
test "$(run)" = "$tmp/path/tsgo|--lsp|--stdio|"
mv "$tmp/path/tsgo" "$tmp/unused"
if run --check > "$tmp/out" 2> "$tmp/err"; then exit 1; fi
test ! -s "$tmp/out"
grep -qF 'TypeScript 7' "$tmp/err"
