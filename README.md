# Release Board

A small website that shows **which version of itself is running**: version, environment, Jenkins build number and Git commit. Each time the pipeline deploys, the page changes, so you can see CI/CD working.

No external npm packages are used. The app runs on Node.js built-ins only.

## Developer → Release handoff

| Item | Value |
|---|---|
| Runtime | Node.js 20 or newer (the Docker image uses Node 22) |
| Install | `npm ci` |
| Test | `npm test` (exit code 0 = pass, anything else = fail) |
| Start | `npm start` |
| Port | `3000` (change with `PORT`) |
| Health check | `GET /health` returns `200` and `{"status":"UP"}` |
| Version check | `GET /api/version` |
| Container | `Dockerfile` in the repo root |

### Environment variables (set by the pipeline, not by the developer)

| Variable | Meaning | Default |
|---|---|---|
| `PORT` | Port to listen on | `3000` |
| `APP_ENV` | `staging` or `production` (sets the badge colour) | `local` |
| `BUILD_NUMBER` | Jenkins build number | `dev` |
| `GIT_COMMIT` | Commit hash that was built | `unknown` |
| `BUILD_TIME` | When the image was built | `not set` |

### Release rules
- The version lives in `package.json` and follows semantic versioning (MAJOR.MINOR.PATCH).
- Every version needs an entry in `public/release-notes.json`. A test checks this, so forgetting the notes fails the build.

## Run it locally (no Docker)

```bash
npm ci
npm test
npm start
# open http://localhost:3000
```

## Run it with Docker

```bash
docker build -t release-board:1.0.0 \
  --build-arg BUILD_NUMBER=1 \
  --build-arg GIT_COMMIT=$(git rev-parse HEAD) \
  --build-arg BUILD_TIME="$(date -u +%Y-%m-%dT%H:%MZ)" .

docker run -d --name release-board -p 80:3000 -e APP_ENV=staging release-board:1.0.0

curl http://localhost/health
```

## Endpoints

| Path | Returns |
|---|---|
| `/` | HTML page |
| `/health` | Health status (JSON) |
| `/api/version` | Build information (JSON) |
| `/api/release-notes` | Release notes (JSON) |
