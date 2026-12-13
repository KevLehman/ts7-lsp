const assert = require('node:assert/strict');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join, basename } = require('node:path');
const { pathToFileURL } = require('node:url');
const { createMessageConnection, StreamMessageReader, StreamMessageWriter } = require('vscode-jsonrpc/node');

const server = spawn(join(__dirname, '../../plugins/ts7-lsp/bin/ts7-lsp'), {
  cwd: __dirname,
  env: { ...process.env, CLAUDE_PROJECT_DIR: __dirname },
  stdio: ['pipe', 'pipe', 'inherit'],
});
const exited = once(server, 'exit');
const client = createMessageConnection(new StreamMessageReader(server.stdout), new StreamMessageWriter(server.stdin));
const rootUri = pathToFileURL(__dirname).href;
const timer = setTimeout(() => {
  console.error('Timed out waiting for TypeScript');
  server.kill();
  process.exitCode = 1;
}, 15000);

async function trace() {
  // This one-shot client uses a fixed snapshot. No files change while it runs.
  client.onRequest('client/registerCapability', () => null);
  client.onRequest('client/unregisterCapability', () => null);
  client.listen();
  const { serverInfo } = await client.sendRequest('initialize', {
    processId: process.pid, rootUri,
    capabilities: {
      workspace: { didChangeWatchedFiles: { dynamicRegistration: true } },
      textDocument: { diagnostic: {} },
    },
  });
  await client.sendNotification('initialized', {});
  console.log('TypeScript', serverInfo.version);
  for (const file of ['money.ts', 'receipt.ts']) {
    const text = readFileSync(join(__dirname, file), 'utf8');
    await client.sendNotification('textDocument/didOpen', {
      textDocument: { uri: rootUri + '/' + file, languageId: 'typescript', version: 1, text },
    });
  }

  // LSP positions are zero-based. Start on formatTotal, then inspect render.
  const refs = await client.sendRequest('textDocument/references', {
    textDocument: { uri: rootUri + '/money.ts' }, position: { line: 0, character: 19 },
    context: { includeDeclaration: true },
  });
  const textDocument = { uri: rootUri + '/receipt.ts' };
  const call = { textDocument, position: { line: 2, character: 23 } };
  const [definition] = await client.sendRequest('textDocument/definition', call);
  const hover = await client.sendRequest('textDocument/hover', call);
  const { items } = await client.sendRequest('textDocument/diagnostic', { textDocument });

  const location = ({ uri, range }) => basename(uri) + ':' + (range.start.line + 1);
  assert(refs.some(ref => ref.uri === textDocument.uri && ref.range.start.line === call.position.line));
  console.log('References:', [...new Set(refs.map(location))].join(', '));
  console.log('Definition:', location(definition));
  console.log('Hover:', hover.contents.value.trim());
  for (const item of items) console.log('TS' + item.code, item.message);
  if (!items.length) console.log('No diagnostics in receipt.ts');

  // Close stdin after shutdown. TS 7.0.2 reports 'context canceled' on an exit notification.
  await client.sendRequest('shutdown');
  server.stdin.end();
  const [status] = await exited;
  assert.equal(status, 0);
}

trace().catch(error => {
  console.error(error);
  process.exitCode = 1;
  server.kill();
}).finally(() => {
  clearTimeout(timer);
  client.dispose();
});
