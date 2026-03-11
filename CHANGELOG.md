# Changelog

## 2026-03-10

### Change #1
- Flattened the backend into the repo root so `package.json`, `server.js`, and `src/` now live alongside `frontend/`, `database/`, and `images/`.
- Renamed `src/app.js` to `src/appController.js` and switched API routing to an Express router mounted at `/api` (e.g `app.use("/api", apiRouter);`).
- Moved server setup into `server.js` and kept route definitions inside `src/appController.js`.
- Removed `cors` because the frontend is served from the same Express app.
- Kept `node_modules/` ignored and restored `package-lock.json` to git tracking.
