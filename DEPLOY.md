# Deploying the frontend on Vercel (free)

`vercel.json` makes every route (for example `/dashboard` or `/reset-password`) load the app instead of a 404.

1. In Vercel: **Add New → Project**, import this GitHub repository (branch `main`).
2. Vercel detects Vite automatically (build `npm run build`, output `dist`). Leave the defaults.
3. Add two environment variables before deploying:

| Name | Value |
|---|---|
| `VITE_API_URL` | `/api` |
| `VITE_BACKEND_URL` | your backend's own URL, e.g. `https://<your-service>.onrender.com` (used only for the Google sign-in link) |

### Why `/api` and not the backend's URL
Sign-in lives in HttpOnly cookies that page scripts can't read. Browsers only keep cookies like that when the page
and the API are on the same site, and `vercel.app` and `onrender.com` are different sites (Safari refuses them
outright). So `vercel.json` forwards every `/api/...` request to the backend, and the browser only ever talks to
the Vercel URL. If the backend's URL changes, update the `destination` in `vercel.json`.

4. Deploy. You get a URL such as `https://your-app.vercel.app`.
5. Give that URL to the backend: set `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to it (see the backend's `DEPLOY.md`),
   otherwise the browser blocks API calls and Google/password-reset links point to the wrong place.

`VITE_API_URL` and `VITE_BACKEND_URL` are baked in at build time, so after changing them you must redeploy.

Why `https://` matters: pages served over HTTPS cannot call an `http://` API (browsers block it as mixed content).
