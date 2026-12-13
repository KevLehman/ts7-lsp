# ts7-lsp

Connect [Claude Code](https://code.claude.com/docs/en/plugins/code-intelligence) to the native TypeScript 7 language server in your project. The plugin launches the compiler with `--lsp --stdio`. TypeScript handles navigation and diagnostics.

Try asking Claude to:

- Find the definition of an imported function, even when the import uses an alias.
- Find references to a symbol before changing its signature.
- Show the inferred return type and explain an argument type error.

The plugin covers `.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs` and `.cjs`. Diagnostics depend on your project configuration.

## Install

You need a trusted project, TypeScript 7 or later and a POSIX shell (macOS, Linux or WSL). In Claude Code, run:

```text
/plugin marketplace add KevLehman/ts7-lsp
/plugin install ts7-lsp@ts7-lsp --scope local
/reload-plugins
```

Local scope enables the plugin for this project. If the official TypeScript plugin is also enabled here, run `/plugin disable typescript-lsp@claude-plugins-official --scope local` before reloading.

## Check which compiler will run

From the project you want to check, run the launcher from your copy of the plugin:

```sh
/path/to/ts7-lsp/plugins/ts7-lsp/bin/ts7-lsp --check
```

This prints the selected path and version without starting an LSP session. It runs the compiler's `--version` command, so use it only in projects you trust.

1. The launcher checks `node_modules/.bin` under `CLAUDE_PROJECT_DIR` or the current directory when that variable is unset. It never walks up the directory tree.
2. It prefers `tsc` 7 or newer, then the [native preview](https://github.com/microsoft/typescript-go#preview) command `tsgo`. If the only local compiler is too old, startup fails with the detected version on stderr.
3. Only when neither local executable exists does it try the same names on `PATH`. In a monorepo with a hoisted compiler, open Claude Code at the workspace root.

## Try the same server in Codex CLI

The [alias example](examples/alias) is a small Node.js client that starts this checkout's launcher. It sends LSP requests for two fixed files. It uses the local shell in [Codex CLI](https://learn.chatgpt.com/docs/codex/cli) and requires no Claude Code installation.

From the repository root, run:

```sh
cd examples/alias
npm install --ignore-scripts --no-package-lock
codex
```

Run these two shell commands in Codex, one at a time. The first uses ripgrep.

```text
!rg --sort path -n formatTotal money.ts receipt.ts
!node trace.cjs
```

Look for `receipt.ts:3` in the references. The call uses the alias `render`. The example deliberately passes a string to a numeric parameter. Change `render("4250")` to `render(4250)` on that line and rerun `!node trace.cjs`. The reference should remain and TS2345 should disappear. The probe uses fixed line and column positions for this example.

## Test

Run `sh tests/launcher.sh` from the repository root. The tests use temporary compiler stand-ins and require no global TypeScript installation.

## License

MIT
