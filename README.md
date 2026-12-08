# Medixo — delivery man

Couriers register at `/register/delivery-boy`. Approve the account and assign its delivery code in the admin portal. The courier can see shipments for that code, record delivery, missing items and returns, and view cash, earnings and history.

## Run locally

Start the backend following its README. From this directory run:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:3002/login. The frontend sends API requests through a same-origin HTTP proxy. The role and HttpOnly cookie name are fixed per project. For a remote backend, copy `.env.example` to `.env.local` and set `BACKEND_URL`.

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd start
```
