# Deploying the frontend on Vercel (free)

`vercel.json` makes every route (for example `/dashboard` or `/reset-password`) load the app instead of a 404.

1. In Vercel: **Add New → Project**, import this GitHub repository (branch `main`).
2. Vercel detects Vite automatically (build `npm run build`, output `dist`). Leave the defaults.
3. Add one environment variable before deploying:

| Name | Value |
|---|---|
| `VITE_API_URL` | `https://<your-api-host>/api` — your backend URL **ending in `/api`**, and it must be `https://` |

4. Deploy. You get a URL such as `https://your-app.vercel.app`.
5. Give that URL to the backend: set `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to it (see the backend's `DEPLOY.md`),
   otherwise the browser blocks API calls and Google/password-reset links point to the wrong place.

`VITE_API_URL` is baked in at build time, so after changing it you must redeploy.

Why `https://` matters: pages served over HTTPS cannot call an `http://` API (browsers block it as mixed content).
