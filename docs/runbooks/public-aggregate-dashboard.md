# Public Aggregate Dashboard Runbook

The default Google Apps Script web app URL opens the non-login public aggregate dashboard. It shows aggregate vaccine-progress and data-quality information only.

## Pages

- Public aggregate dashboard: open the web app URL without query parameters.
- Staff operational page: open the web app URL with `?page=staff`.

## Public Data Rules

The public endpoint must return aggregate values only. It must not return child names, CID values, addresses, worker names, row-level validation issue messages, raw records, import row JSON, export records, or audit details.

## First Release Behavior

The vaccine-progress tab opens first. Until monthly reporting aggregates are implemented, it shows `กำลังเตรียมข้อมูลรายเดือน`.

The data-quality tab reads current baseline readiness from Google Sheets and shows service-unit-level aggregate status.

## Verification Before Push

Run:

```powershell
npm test
npm run build
```

Confirm `dist/publicDashboard.html` exists before running `npm run push`.
