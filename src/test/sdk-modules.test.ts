import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  initializeSdk,
  setAccessToken,
  stacks,
  updateIdentityUser,
  cache,
  scheduler,
  containers,
  domains,
  integrations,
  gateways,
  monitoring,
  analytics,
  projects,
} from "../index";

describe("@swiftbaseio/admin-sdk v1.4.0 modules", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    initializeSdk("proj_test_123", { baseUrl: "https://api.swiftbase.io" });
    setAccessToken("test_bearer_token");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  function mockFetchOnce(responseBody: any = { ok: true }) {
    const spy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => responseBody,
      text: async () => JSON.stringify(responseBody),
    });
    globalThis.fetch = spy as any;
    return spy;
  }

  it("exports runtime stacks and updateIdentityUser", () => {
    expect(typeof stacks.list).toBe("function");
    expect(typeof stacks.apply).toBe("function");
    expect(typeof updateIdentityUser).toBe("function");
  });

  it("cache module dispatches O(1) get, setJson, getJson, delete, and bulkDelete", async () => {
    const getSpy = mockFetchOnce({ key: "session:1", value: '{"user":"alice"}', ttl: 60, exists: true });
    const parsed = await cache.getJson<{ user: string }>("session:1");
    expect(parsed).toEqual({ user: "alice" });
    expect(getSpy.mock.calls[0][0]).toContain("/api/cache?projectId=proj_test_123&key=session%3A1");

    const setSpy = mockFetchOnce({ success: true });
    await cache.setJson("session:1", { user: "alice" }, 300);
    expect(setSpy.mock.calls[0][1].method).toBe("post");
    expect(JSON.parse(setSpy.mock.calls[0][1].body)).toEqual({
      projectId: "proj_test_123",
      key: "session:1",
      value: '{"user":"alice"}',
      ttl: 300,
    });

    const bulkSpy = mockFetchOnce({ success: true });
    await cache.bulkDelete(["a", "b"]);
    expect(bulkSpy.mock.calls[0][0]).toContain("/api/cache/bulk-delete");
  });

  it("scheduler module hits /api/scheduler/schedules endpoints with backend field names", async () => {
    const spy = mockFetchOnce([]);
    await scheduler.list();
    expect(spy.mock.calls[0][0]).toContain("/api/scheduler/schedules?projectId=proj_test_123");

    const createSpy = mockFetchOnce({ id: "sch_1" });
    await scheduler.create({
      name: "Nightly",
      cron: "0 2 * * *",
      containerId: "cnt_1",
      path: "/internal/sync",
      method: "POST",
      active: true,
    });
    expect(createSpy.mock.calls[0][1].method).toBe("post");
    expect(createSpy.mock.calls[0][0]).toContain("/api/scheduler/schedules");
    expect(JSON.parse(createSpy.mock.calls[0][1].body)).toMatchObject({
      projectId: "proj_test_123",
      name: "Nightly",
      cron: "0 2 * * *",
      active: true,
    });

    const statusSpy = mockFetchOnce({ id: "sch_1", active: false });
    await scheduler.setStatus("sch_1", false);
    expect(JSON.parse(statusSpy.mock.calls[0][1].body)).toEqual({ active: false });

    const delSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      headers: new Headers(),
      text: async () => "",
      json: async () => { throw new Error("should not call json on 204"); },
    });
    globalThis.fetch = delSpy as any;
    await expect(scheduler.delete("sch_1")).resolves.toBeUndefined();
  });

  it("containers, domains, and gateways modules hit expected REST paths", async () => {
    const cSpy = mockFetchOnce({ success: true });
    await containers.redeployGit("cnt_1");
    expect(cSpy.mock.calls[0][0]).toContain("/api/containers/cnt_1/redeploy-git");
    expect(cSpy.mock.calls[0][1].method).toBe("post");

    const dSpy = mockFetchOnce({ verified: true });
    await domains.verify("dom_1");
    expect(dSpy.mock.calls[0][0]).toContain("/api/domains/dom_1/verify");

    const gSpy = mockFetchOnce({ id: "rt_1" });
    await gateways.addRoute("gw_1", { pathPrefix: "/v1", containerId: "cnt_1", authMode: "users" });
    expect(gSpy.mock.calls[0][0]).toContain("/api/gateways/gw_1/routes");
    expect(JSON.parse(gSpy.mock.calls[0][1].body)).toMatchObject({
      pathPrefix: "/v1",
      containerId: "cnt_1",
      authMode: "users",
    });
  });

  it("integrations, monitoring, analytics, and projects modules hit expected paths", async () => {
    const iSpy = mockFetchOnce({ success: true });
    await integrations.cloudflare.purgeCache();
    expect(iSpy.mock.calls[0][0]).toContain("/api/integrations/cloudflare/purge");

    const mSpy = mockFetchOnce({ logs: [] });
    await monitoring.getLogs({ levels: "error", limit: 20 });
    expect(mSpy.mock.calls[0][0]).toContain("/api/monitoring/logs?projectId=proj_test_123&levels=error&limit=20");

    const spSpy = mockFetchOnce({ id: "sp_1" });
    await monitoring.updateStatusPage("sp_1", { name: "Updated Status" });
    expect(spSpy.mock.calls[0][0]).toContain("/api/monitoring/status-pages/sp_1");

    const aSpy = mockFetchOnce({ totalRequests: 100 });
    await analytics.getProjectAnalytics({ range: "24h", granularity: "hourly", containers: ["cnt_1", "cnt_2"] });
    expect(aSpy.mock.calls[0][0]).toContain(
      "/api/projects/proj_test_123/analytics?range=24h&granularity=hourly&containers=cnt_1%2Ccnt_2"
    );

    const pSpy = mockFetchOnce({ members: [] });
    await projects.listMembers();
    expect(pSpy.mock.calls[0][0]).toContain("/api/projects/proj_test_123/members");
  });

  it("ai module uses aiApiKey / per-call apiKey without affecting accessToken or triggering reauthenticate on 401", async () => {
    const { ai, app } = await import("../index");

    initializeSdk("proj_test_123", {
      baseUrl: "https://api.swiftbase.io",
      serviceId: "svc_1",
      serviceKey: "sec_1",
      aiApiKey: "sb-ai-global",
    });
    setAccessToken("user_jwt_token");

    const globalSpy = mockFetchOnce({ choices: [{ message: { role: "assistant", content: "hi" } }] });
    await ai.chat.completions.create({ messages: [{ role: "user", content: "hello" }] });
    expect(globalSpy.mock.calls[0][1].headers.Authorization).toBe("Bearer sb-ai-global");
    expect(app.accessToken?.value()).toBe("user_jwt_token");

    const perCallSpy = mockFetchOnce({ choices: [{ message: { role: "assistant", content: "hi" } }] });
    await ai.chat.completions.create({
      messages: [{ role: "user", content: "hello" }],
      apiKey: "sb-ai-override",
    });
    expect(perCallSpy.mock.calls[0][1].headers.Authorization).toBe("Bearer sb-ai-override");

    const unauthSpy = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => JSON.stringify({ message: "Invalid AI key" }),
      json: async () => ({ message: "Invalid AI key" }),
    });
    globalThis.fetch = unauthSpy as any;
    await expect(
      ai.chat.completions.create({ messages: [{ role: "user", content: "hello" }] })
    ).rejects.toThrow("Invalid AI key");
    expect(unauthSpy).toHaveBeenCalledTimes(1);

    // Clearing aiApiKey via empty string works
    initializeSdk("proj_test_123", { aiApiKey: "" });
    expect(app.aiApiKey).toBeUndefined();
  });
});
