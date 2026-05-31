# Public Aggregate Dashboard Runbook

The default Google Apps Script web app URL opens the non-login public aggregate dashboard. It shows aggregate vaccine-progress and data-quality information only.

## Pages

- Public aggregate dashboard: open the web app URL without query parameters.
- Staff operational page: open the web app URL with `?page=staff`.

## Deployment Settings

Use two deployments so the public URL cannot call staff operations.

The public aggregate web app must run as the deploying user and allow anonymous access. Build it with `npm run build` and use `appsscript.json`:

```json
{
  "webapp": {
    "executeAs": "USER_DEPLOYING",
    "access": "ANYONE_ANONYMOUS"
  }
}
```

The staff web app must run as the accessing user and stay domain-restricted. Build it with `npm run build:staff` and use `appsscript.staff.json`:

```json
{
  "webapp": {
    "executeAs": "USER_ACCESSING",
    "access": "DOMAIN"
  }
}
```

Deployment mode is embedded into the bundled `Code.js` at build time. Do not use Script Properties to switch between public and staff behavior in the same pushed artifact.

Staff operations still enforce their own role checks after the staff page loads. In public builds, only `doGet` and `getPublicDashboardModel` are exposed to `google.script.run`; staff import, approval, confirmation, provisioning, and admin-model functions are not assigned to the public server surface.

## Public Data Rules

The public endpoint must return aggregate values only. It must not return child names, CID values, addresses, worker names, row-level validation issue messages, raw records, import row JSON, export records, or audit details.

## First Release Behavior

The vaccine-progress tab opens first. Until monthly reporting aggregates are implemented, it shows `กำลังเตรียมข้อมูลรายเดือน`.

The data-quality tab reads current baseline readiness from Google Sheets and shows service-unit-level aggregate status.

## Verification Before Push

Run:

```powershell
npm install
npm test
npm run build
npm run build:staff
```

Confirm `dist/publicDashboard.html`, `dist/staffAccess.html`, and `dist/adminBaseline.html` exist before pushing the target deployment.

Push the target deployment with the matching command:

```powershell
npm run push:public
npm run push:staff
```

In a Codex worktree on Google Drive, `npm install` can be slow or fail to finish. If dependencies are unavailable but the main checkout already has them, use a temporary dependency path for build verification:

```powershell
$env:NODE_PATH = (Join-Path $env:TEMP 'dashboard-vaccine-build-deps\node_modules')
npm run build
```
