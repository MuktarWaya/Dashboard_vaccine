import { describe, expect, it } from "vitest";
import type { BaselineBatch } from "../../src/domain/baseline";
import {
  buildPublicDashboardModel,
  PUBLIC_DASHBOARD_FORBIDDEN_KEYS,
  publicDashboardContainsForbiddenKeys,
  type PublicServiceUnit,
} from "../../src/domain/publicDashboard";

const serviceUnits: PublicServiceUnit[] = [
  { serviceUnitCode: "09940", serviceUnitName: "รพ.สต.บ้านหนึ่ง" },
  { serviceUnitCode: "09941", serviceUnitName: "รพ.สต.บ้านสอง" },
  { serviceUnitCode: "09942", serviceUnitName: "รพ.สต.บ้านสาม" },
];

function batch(overrides: Partial<BaselineBatch>): BaselineBatch {
  return {
    batchId: "batch-1",
    serviceUnitCode: "09940",
    state: "VALIDATED",
    rowCount: 10,
    issues: [],
    stagedBy: "district@example.go.th",
    stagedAt: "2026-06-01T09:00:00+07:00",
    ...overrides,
  };
}

describe("public dashboard model", () => {
  it("builds data quality aggregates for active service units", () => {
    const model = buildPublicDashboardModel({
      now: "2026-06-02T08:00:00+07:00",
      serviceUnits,
      baselineBatches: [
        batch({
          batchId: "confirmed",
          serviceUnitCode: "09940",
          state: "UNIT_CONFIRMED",
          rowCount: 100,
          confirmedBy: "unit@example.go.th",
          confirmedAt: "2026-06-02T07:00:00+07:00",
        }),
        batch({
          batchId: "approved",
          serviceUnitCode: "09941",
          state: "DISTRICT_APPROVED",
          rowCount: 50,
          approvedBy: "district@example.go.th",
          approvedAt: "2026-06-01T12:00:00+07:00",
        }),
        batch({
          batchId: "issues",
          serviceUnitCode: "09942",
          state: "REJECTED",
          rowCount: 20,
          issues: [{ rowNumber: 2, field: "cid", code: "INVALID_CID", message: "bad cid" }],
        }),
      ],
    });

    expect(model.vaccineProgress).toEqual({
      state: "NOT_READY",
      message: "กำลังเตรียมข้อมูลรายเดือน",
    });
    expect(model.dataQuality).toMatchObject({
      confirmedUnits: 1,
      totalUnits: 3,
      confirmedChildren: 100,
      provisionalChildren: 50,
      unitsNeedingFollowUp: 2,
    });
    expect(model.dataQuality.serviceUnits).toEqual([
      {
        serviceUnitCode: "09940",
        serviceUnitName: "รพ.สต.บ้านหนึ่ง",
        baselineStatus: "ยืนยันแล้ว",
        confirmedChildren: 100,
        provisionalChildren: 0,
        pendingIssueCount: 0,
        lastUpdatedAt: "2026-06-02T07:00:00+07:00",
      },
      {
        serviceUnitCode: "09941",
        serviceUnitName: "รพ.สต.บ้านสอง",
        baselineStatus: "รอหน่วยบริการรับรอง",
        confirmedChildren: 0,
        provisionalChildren: 50,
        pendingIssueCount: 0,
        lastUpdatedAt: "2026-06-01T12:00:00+07:00",
      },
      {
        serviceUnitCode: "09942",
        serviceUnitName: "รพ.สต.บ้านสาม",
        baselineStatus: "มีประเด็นต้องแก้",
        confirmedChildren: 0,
        provisionalChildren: 0,
        pendingIssueCount: 1,
        lastUpdatedAt: "2026-06-01T09:00:00+07:00",
      },
    ]);
  });

  it("does not expose forbidden operational keys", () => {
    const model = buildPublicDashboardModel({
      now: "2026-06-02T08:00:00+07:00",
      serviceUnits,
      baselineBatches: [batch({ issues: [{ rowNumber: 2, field: "cid", code: "INVALID_CID", message: "bad cid" }] })],
    });

    expect(PUBLIC_DASHBOARD_FORBIDDEN_KEYS).toContain("record_json");
    expect(publicDashboardContainsForbiddenKeys(model)).toBe(false);
    expect(JSON.stringify(model)).not.toContain("bad cid");
    expect(JSON.stringify(model)).not.toContain("rowNumber");
  });

  it("keeps public JSON free of child and operational field names", () => {
    const model = buildPublicDashboardModel({
      now: "2026-06-02T08:00:00+07:00",
      serviceUnits,
      baselineBatches: [
        batch({
          batchId: "private-source",
          serviceUnitCode: "09940",
          state: "REJECTED",
          rowCount: 1,
          issues: [{ rowNumber: 2, field: "cid", code: "INVALID_CID", message: "เลข CID ไม่ถูกต้อง" }],
        }),
      ],
    });
    const publicJson = JSON.stringify(model);

    ["cid", "CID", "record_json", "firstName", "lastName", "houseNumber", "primaryVhvName", "rowNumber", "เลข CID ไม่ถูกต้อง"].forEach(
      (forbidden) => expect(publicJson).not.toContain(forbidden),
    );
  });

  it("keeps confirmed baseline counts when a later rejected batch needs follow-up", () => {
    const model = buildPublicDashboardModel({
      now: "2026-06-03T08:00:00+07:00",
      serviceUnits: [serviceUnits[0]],
      baselineBatches: [
        batch({
          batchId: "confirmed",
          serviceUnitCode: "09940",
          state: "UNIT_CONFIRMED",
          rowCount: 100,
          confirmedAt: "2026-06-02T07:00:00+07:00",
        }),
        batch({
          batchId: "rejected-later",
          serviceUnitCode: "09940",
          state: "REJECTED",
          rowCount: 12,
          issues: [{ rowNumber: 2, field: "cid", code: "INVALID_CID", message: "bad cid" }],
          stagedAt: "2026-06-03T07:00:00+07:00",
        }),
      ],
    });

    expect(model.dataQuality.confirmedUnits).toBe(1);
    expect(model.dataQuality.confirmedChildren).toBe(100);
    expect(model.dataQuality.unitsNeedingFollowUp).toBe(1);
    expect(model.dataQuality.serviceUnits[0]).toMatchObject({
      baselineStatus: "มีประเด็นต้องแก้",
      confirmedChildren: 100,
      provisionalChildren: 0,
      pendingIssueCount: 1,
      lastUpdatedAt: "2026-06-03T07:00:00+07:00",
    });
  });

  it("only allows message on vaccine progress", () => {
    const model = buildPublicDashboardModel({
      now: "2026-06-02T08:00:00+07:00",
      serviceUnits,
      baselineBatches: [],
    });

    expect(publicDashboardContainsForbiddenKeys({ state: "NOT_READY", message: "bad cid" })).toBe(true);
    expect(publicDashboardContainsForbiddenKeys(model)).toBe(false);
  });
});
