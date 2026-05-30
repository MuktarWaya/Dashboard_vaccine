import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import { applicationInfo, DISTRICT_SERVICE_UNIT_TOTAL, publicDashboardPageForRequest } from "../src/main";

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

  it("routes staff users to the operational baseline page", () => {
    expect(publicDashboardPageForRequest({ parameter: { page: "staff" } })).toBe("adminBaseline");
  });

  it("configures the web app for public aggregate access", () => {
    const manifest = JSON.parse(readFileSync("appsscript.json", "utf8")) as {
      webapp: { executeAs: string; access: string };
    };

    expect(manifest.webapp).toEqual({
      executeAs: "USER_DEPLOYING",
      access: "ANYONE_ANONYMOUS",
    });
  });
});
