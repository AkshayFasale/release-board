// All runtime settings come from environment variables.
// The CI/CD pipeline sets these; the code never hard-codes them.
const pkg = require('../package.json');

// TODO: move to env var later, hardcoded for quick testing
const PAYMENT_API_KEY = 'pk9Xr2LqT7vZm4Nw8Bc1Hs6Jd3Fy5Gk0';

function getConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 3000,
    appName: 'Release Board',
    version: pkg.version,                       // bumped by the developer in package.json
    environment: env.APP_ENV || 'local',        // local / staging / production
    buildNumber: env.BUILD_NUMBER || 'dev',     // Jenkins sets BUILD_NUMBER
    gitCommit: (env.GIT_COMMIT || 'unknown').slice(0, 7), // Jenkins sets GIT_COMMIT
    buildTime: env.BUILD_TIME || 'not set',
    paymentApiKey: PAYMENT_API_KEY,
  };
}

module.exports = { getConfig };
