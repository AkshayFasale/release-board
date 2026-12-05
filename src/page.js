// Server-rendered HTML page. No front-end framework, so there is no separate build step.

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const envColors = {
  production: '#1f9d55',
  staging: '#d97706',
  local: '#6b7280',
};

function renderPage(config, notes) {
  const color = envColors[config.environment] || envColors.local;
  const notesHtml = notes
    .map(
      (n) => `
      <article class="note">
        <h3>v${escapeHtml(n.version)} <span>${escapeHtml(n.date)}</span></h3>
        <ul>${n.changes.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
      </article>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(config.appName)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, sans-serif; background: #f4f5f7; color: #1f2937; }
    header { background: #111827; color: #fff; padding: 28px 24px; }
    header h1 { margin: 0 0 6px; font-size: 26px; }
    header p { margin: 0; color: #9ca3af; }
    .badge { display: inline-block; margin-top: 14px; padding: 4px 12px; border-radius: 999px;
             background: ${color}; color: #fff; font-weight: 600; font-size: 13px; text-transform: uppercase; letter-spacing: .05em; }
    main { max-width: 820px; margin: 0 auto; padding: 24px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 28px; }
    .card { background: #fff; border-radius: 10px; padding: 16px; border: 1px solid #e5e7eb; }
    .card .label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: .05em; }
    .card .value { font-size: 20px; font-weight: 700; margin-top: 6px; font-family: ui-monospace, Consolas, monospace; word-break: break-all; }
    h2 { font-size: 18px; }
    .note { background: #fff; border-radius: 10px; padding: 16px 20px; border: 1px solid #e5e7eb; margin-bottom: 12px; }
    .note h3 { margin: 0 0 8px; font-size: 16px; }
    .note h3 span { color: #6b7280; font-weight: 400; font-size: 13px; margin-left: 8px; }
    .note ul { margin: 0; padding-left: 20px; }
    footer { text-align: center; color: #9ca3af; font-size: 13px; padding: 24px; }
    footer a { color: #6b7280; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(config.appName)}</h1>
    <p>Shows exactly which build is running on this server.</p>
    <span class="badge">${escapeHtml(config.environment)}</span>
  </header>
  <main>
    <div class="grid">
      <div class="card"><div class="label">Version</div><div class="value">v${escapeHtml(config.version)}</div></div>
      <div class="card"><div class="label">Build number</div><div class="value">#${escapeHtml(config.buildNumber)}</div></div>
      <div class="card"><div class="label">Git commit</div><div class="value">${escapeHtml(config.gitCommit)}</div></div>
      <div class="card"><div class="label">Built at</div><div class="value" style="font-size:14px">${escapeHtml(config.buildTime)}</div></div>
    </div>
    <h2>Release notes</h2>
    ${notesHtml}
  </main>
  <footer><a href="/health">/health</a> · <a href="/api/version">/api/version</a></footer>
</body>
</html>`;
}

module.exports = { renderPage, escapeHtml };
