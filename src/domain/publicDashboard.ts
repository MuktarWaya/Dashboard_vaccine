import type { BaselineBatch } from "./baseline";

export interface PublicServiceUnit {
  serviceUnitCode: string;
  serviceUnitName: string;
}

export interface PublicDataQualityUnit {
  serviceUnitCode: string;
  serviceUnitName: string;
  baselineStatus: "ยังไม่ส่งข้อมูล" | "รอตรวจรับ" | "รอหน่วยบริการรับรอง" | "ยืนยันแล้ว" | "มีประเด็นต้องแก้";
  confirmedChildren: number;
  provisionalChildren: number;
  pendingIssueCount: number;
  lastUpdatedAt: string;
}

export interface PublicDashboardModel {
  lastUpdatedAt: string;
  vaccineProgress: {
    state: "NOT_READY";
    message: string;
  };
  dataQuality: {
    confirmedUnits: number;
    totalUnits: number;
    confirmedChildren: number;
    provisionalChildren: number;
    unitsNeedingFollowUp: number;
    serviceUnits: PublicDataQualityUnit[];
  };
}

export const PUBLIC_DASHBOARD_FORBIDDEN_KEYS = [
  "cid",
  "firstName",
  "lastName",
  "houseNumber",
  "address",
  "primaryVhvName",
  "primaryFamilyHealthVolunteerName",
  "record_json",
  "recordJson",
  "issues",
  "rowNumber",
  "message",
] as const;

interface BuildPublicDashboardModelInput {
  now: string;
  serviceUnits: PublicServiceUnit[];
  baselineBatches: BaselineBatch[];
}

export function buildPublicDashboardModel(input: BuildPublicDashboardModelInput): PublicDashboardModel {
  const units = input.serviceUnits.map((unit) => buildDataQualityUnit(unit, input.baselineBatches));
  return {
    lastUpdatedAt: input.now,
    vaccineProgress: {
      state: "NOT_READY",
      message: "กำลังเตรียมข้อมูลรายเดือน",
    },
    dataQuality: {
      confirmedUnits: units.filter((unit) => unit.confirmedChildren > 0).length,
      totalUnits: input.serviceUnits.length,
      confirmedChildren: units.reduce((sum, unit) => sum + unit.confirmedChildren, 0),
      provisionalChildren: units.reduce((sum, unit) => sum + unit.provisionalChildren, 0),
      unitsNeedingFollowUp: units.filter((unit) => unit.baselineStatus !== "ยืนยันแล้ว").length,
      serviceUnits: units,
    },
  };
}

export function publicDashboardContainsForbiddenKeys(value: unknown): boolean {
  return containsForbiddenKey(value, new Set(PUBLIC_DASHBOARD_FORBIDDEN_KEYS), []);
}

function buildDataQualityUnit(unit: PublicServiceUnit, batches: BaselineBatch[]): PublicDataQualityUnit {
  const unitBatches = batches
    .filter((batch) => batch.serviceUnitCode === unit.serviceUnitCode)
    .sort((left, right) => timestampOf(right).localeCompare(timestampOf(left)));
  const latest = unitBatches[0];
  const confirmed = unitBatches.find((batch) => batch.state === "UNIT_CONFIRMED");
  const provisional = confirmed ? undefined : unitBatches.find((batch) => batch.state === "DISTRICT_APPROVED");

  if (!latest) {
    return {
      ...unit,
      baselineStatus: "ยังไม่ส่งข้อมูล",
      confirmedChildren: 0,
      provisionalChildren: 0,
      pendingIssueCount: 0,
      lastUpdatedAt: "",
    };
  }

  return {
    ...unit,
    baselineStatus: statusOf(latest),
    confirmedChildren: confirmed?.rowCount ?? 0,
    provisionalChildren: provisional?.rowCount ?? 0,
    pendingIssueCount: latest.issues.length,
    lastUpdatedAt: timestampOf(latest),
  };
}

function statusOf(batch: BaselineBatch): PublicDataQualityUnit["baselineStatus"] {
  if (batch.issues.length > 0 || batch.state === "REJECTED") {
    return "มีประเด็นต้องแก้";
  }
  if (batch.state === "UNIT_CONFIRMED") {
    return "ยืนยันแล้ว";
  }
  if (batch.state === "DISTRICT_APPROVED") {
    return "รอหน่วยบริการรับรอง";
  }
  return "รอตรวจรับ";
}

function timestampOf(batch: BaselineBatch): string {
  return batch.confirmedAt ?? batch.approvedAt ?? batch.stagedAt;
}

function containsForbiddenKey(value: unknown, forbidden: ReadonlySet<string>, path: string[]): boolean {
  if (Array.isArray(value)) {
    return value.some((item) => containsForbiddenKey(item, forbidden, path));
  }
  if (!value || typeof value !== "object") {
    return false;
  }
  return Object.entries(value as Record<string, unknown>).some(
    ([key, nested]) =>
      (forbidden.has(key) && !isAllowedPublicDashboardPath([...path, key])) ||
      containsForbiddenKey(nested, forbidden, [...path, key]),
  );
}

function isAllowedPublicDashboardPath(path: string[]): boolean {
  return path.length === 2 && path[0] === "vaccineProgress" && path[1] === "message";
}
