// Unit tests, run with `npm test` (Node's built-in test runner, no extra packages).
// The pipeline runs these on every push; a failing test stops the deploy.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { createHandler } = require('../src/app');
const { getConfig } = require('../src/config');
const { escapeHtml } = require('../src/page');

let server;
let baseUrl;

before(async () => {
  const config = getConfig({ APP_ENV: 'test', BUILD_NUMBER: '42', GIT_COMMIT: 'abcdef1234567' });
  server = http.createServer(createHandler(config));
  await new Promise((resolve) => server.listen(0, resolve)); // port 0 = any free port
  baseUrl = `http://localhost:${server.address().port}`;
});

after(() => server.close());

test('GET /health returns UP', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.status, 'UP');
});

test('GET /api/version shows build info from environment variables', async () => {
  const body = await (await fetch(`${baseUrl}/api/version`)).json();
  assert.strictEqual(body.environment, 'test');
  assert.strictEqual(body.build, '42');
  assert.strictEqual(body.commit, 'abcdef1'); // shortened to 7 characters
  assert.match(body.version, /^\d+\.\d+\.\d+$/); // semantic version
});

test('GET / returns the HTML page', async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.strictEqual(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(await res.text(), /Release Board/);
});

test('release notes include the current version', async () => {
  const notes = await (await fetch(`${baseUrl}/api/release-notes`)).json();
  const { version } = require('../package.json');
  assert.ok(
    notes.some((n) => n.version === version),
    `release-notes.json has no entry for v${version}`
  );
});

test('unknown route returns 404', async () => {
  const res = await fetch(`${baseUrl}/does-not-exist`);
  assert.strictEqual(res.status, 404);
});

test('POST is rejected', async () => {
  const res = await fetch(`${baseUrl}/health`, { method: 'POST' });
  assert.strictEqual(res.status, 405);
});

test('config falls back to safe defaults when nothing is set', () => {
  const config = getConfig({});
  assert.strictEqual(config.port, 3000);
  assert.strictEqual(config.environment, 'local');
  assert.strictEqual(config.buildNumber, 'dev');
  assert.strictEqual(config.gitCommit, 'unknown');
});

test('HTML is escaped', () => {
  assert.strictEqual(escapeHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
});
