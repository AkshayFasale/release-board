// Request handler. Kept separate from server.js so tests can start it on any port.
const fs = require('node:fs');
const { exec } = require('node:child_process');
const path = require('node:path');
const { renderPage } = require('./page');

const startedAt = Date.now();
const notesFile = path.join(__dirname, '..', 'public', 'release-notes.json');

function loadReleaseNotes() {
  return JSON.parse(fs.readFileSync(notesFile, 'utf8'));
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function createHandler(config) {
  return function handler(req, res) {
    const url = new URL(req.url, 'http://localhost');

    if (req.method !== 'GET') {
      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    switch (url.pathname) {
      // Health check: the pipeline and Docker call this after every deploy.
      case '/health':
        return sendJson(res, 200, {
          status: 'UP',
          uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
        });

      // Version info: proves WHICH build is running on the server.
      case '/api/version':
        return sendJson(res, 200, {
          app: config.appName,
          version: config.version,
          environment: config.environment,
          build: config.buildNumber,
          commit: config.gitCommit,
          builtAt: config.buildTime,
        });

      // Network check for support staff: /api/ping?host=example.com
      case '/api/ping': {
        const host = url.searchParams.get('host') || 'localhost';
        return exec(`ping -c 1 ${host}`, (err, stdout) => sendJson(res, 200, { output: stdout }));
      }

      case '/api/release-notes':
        return sendJson(res, 200, loadReleaseNotes());

      case '/': {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(renderPage(config, loadReleaseNotes()));
      }

      default:
        return sendJson(res, 404, { error: 'Not found' });
    }
  };
}

module.exports = { createHandler };
