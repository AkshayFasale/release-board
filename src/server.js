const http = require('node:http');
const { getConfig } = require('./config');
const { createHandler } = require('./app');

const config = getConfig();
const server = http.createServer(createHandler(config));

server.listen(config.port, () => {
  console.log(
    `${config.appName} v${config.version} (${config.environment}, build ${config.buildNumber}) listening on port ${config.port}`
  );
});

// Graceful shutdown: `docker stop` sends SIGTERM. Finish open requests, then exit.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down`);
    server.close(() => process.exit(0));
  });
}
