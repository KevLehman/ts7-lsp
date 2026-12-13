# ts7-lsp

Find definitions, trace references and check types in TypeScript and JavaScript with Claude Code and the native TypeScript 7 language server.

```text
/plugin install ts7-lsp --marketplace KevLehman/ts7-lsp --scope local
```

The launcher prefers the project's `tsc` 7+ or `tsgo` in `node_modules/.bin`. It checks `PATH` only if neither executable exists locally. Run this plugin's `bin/ts7-lsp --check` from a trusted project to see the selected compiler and version.

See the [repository README](https://github.com/KevLehman/ts7-lsp#readme) for setup and troubleshooting.
