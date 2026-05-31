import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import {
  applicationInfo,
  DISTRICT_SERVICE_UNIT_TOTAL,
  exposedServerFunctionNames,
  publicDashboardPageForRequest,
  serverFunctionMap,
} from "../src/main";

describe("Dashboard Vaccine scaffold", () => {
  it("identifies the baseline registry capability", () => {
    expect(applicationInfo()).toEqual({
      application: "Dashboard Vaccine",
      capability: "baseline-registry",
      version: "0.1.0",
    });
  });

  it("keeps baseline coverage denominator district-wide during one-unit dry runs", () => {
    expect(DISTRICT_SERVICE_UNIT_TOTAL).toBe(14);
  });

  it("uses the public dashboard as the default web app page", () => {
    expect(publicDashboardPageForRequest()).toBe("publicDashboard");
    expect(publicDashboardPageForRequest({ parameter: {} })).toBe("publicDashboard");
  });

  it("keeps staff operations off the public deployment route", () => {
    expect(publicDashboardPageForRequest({ parameter: { page: "staff" } }, "PUBLIC")).toBe("staffAccess");
    expect(exposedServerFunctionNames("PUBLIC")).toEqual(["doGet", "getPublicDashboardModel"]);
    expect(Object.keys(serverFunctionMap("PUBLIC")).sort()).toEqual(["doGet", "getPublicDashboardModel"]);
    expect(Object.keys(serverFunctionMap("PUBLIC"))).not.toContain("provisionBaselineTables");
  });

  it("routes staff users to the operational baseline page in staff deployment mode", () => {
    expect(publicDashboardPageForRequest(undefined, "STAFF")).toBe("adminBaseline");
    expect(publicDashboardPageForRequest({ parameter: { page: "staff" } }, "STAFF")).toBe("adminBaseline");
    expect(exposedServerFunctionNames("STAFF")).toEqual([
      "doGet",
      "provisionBaselineTables",
      "stageBaselineRows",
      "approveBaselineBatch",
      "confirmBaselineBatch",
      "getBaselineAdminModel",
    ]);
  });

  it("configures the public web app for public aggregate access", () => {
    const manifest = JSON.parse(readFileSync("appsscript.json", "utf8")) as {
      webapp: { executeAs: string; access: string };
    };

    expect(manifest.webapp).toEqual({
      executeAs: "USER_DEPLOYING",
      access: "ANYONE_ANONYMOUS",
    });
  });

  it("keeps a separate staff deployment manifest for organizational login", () => {
    const manifest = JSON.parse(readFileSync("appsscript.staff.json", "utf8")) as {
      webapp: { executeAs: string; access: string };
    };

    expect(manifest.webapp).toEqual({
      executeAs: "USER_ACCESSING",
      access: "DOMAIN",
    });
  });

  it("keeps public and staff push commands on matching build targets", () => {
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts["push:public"]).toBe("npm run build && clasp push");
    expect(packageJson.scripts["push:staff"]).toBe("npm run build:staff && clasp push");
    expect(packageJson.scripts.push).toBe("npm run push:public");
  });
});
