// All runtime settings come from environment variables.
// The CI/CD pipeline sets these; the code never hard-codes them.
const pkg = require('../package.json');

function getConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 3000,
    appName: 'Release Board',
    version: pkg.version,                       // bumped by the developer in package.json
    environment: env.APP_ENV || 'local',        // local / staging / production
    buildNumber: env.BUILD_NUMBER || 'dev',     // Jenkins sets BUILD_NUMBER
    gitCommit: (env.GIT_COMMIT || 'unknown').slice(0, 7), // Jenkins sets GIT_COMMIT
    buildTime: env.BUILD_TIME || 'not set',
  };
}

module.exports = { getConfig };
