# Public Aggregate Dashboard Runbook

The default Google Apps Script web app URL opens the non-login public aggregate dashboard. It shows aggregate vaccine-progress and data-quality information only.

## Pages

- Public aggregate dashboard: open the web app URL without query parameters.
- Staff operational page: open the web app URL with `?page=staff`.

## Deployment Settings

The Apps Script web app must run as the deploying user and allow anonymous access:

```json
{
  "webapp": {
    "executeAs": "USER_DEPLOYING",
    "access": "ANYONE_ANONYMOUS"
  }
}
```

Staff operations still enforce their own role checks after the staff page loads.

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
```

Confirm `dist/publicDashboard.html` exists before running `npm run push`.

In a Codex worktree on Google Drive, `npm install` can be slow or fail to finish. If dependencies are unavailable but the main checkout already has them, use a temporary dependency path for build verification:

```powershell
$env:NODE_PATH = (Join-Path $env:TEMP 'dashboard-vaccine-build-deps\node_modules')
npm run build
```
