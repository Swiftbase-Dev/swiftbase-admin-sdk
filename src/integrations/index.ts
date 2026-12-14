import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export type IntegrationProvider = "fusiondesk" | "cloudflare" | "stripe" | "github";

export const integrations = {
  async list(projectId?: string): Promise<{ integrations: any[] }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/integrations", { projectId: pid });
  },

  async upsert(
    provider: IntegrationProvider,
    input: {
      projectId?: string;
      config?: Record<string, any>;
      secrets?: Record<string, string>;
      enabled?: boolean;
    }
  ): Promise<any> {
    const pid = input.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.PUT, `/api/integrations/${encodeURIComponent(provider)}`, undefined, {
      ...input,
      projectId: pid,
    });
  },

  async test(
    provider: IntegrationProvider,
    input: {
      projectId?: string;
      config?: Record<string, any>;
      secrets?: Record<string, string>;
    } = {}
  ): Promise<{ ok: boolean; message: string; details?: Record<string, any> }> {
    const pid = input.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, `/api/integrations/${encodeURIComponent(provider)}/test`, undefined, {
      ...input,
      projectId: pid,
    });
  },

  async remove(provider: IntegrationProvider, projectId?: string): Promise<{ success: boolean }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.DELETE, `/api/integrations/${encodeURIComponent(provider)}`, {
      projectId: pid,
    });
  },

  cloudflare: {
    async syncDns(input: {
      hostname: string;
      target: string;
      zoneId?: string;
      proxied?: boolean;
      projectId?: string;
    }): Promise<{ success: boolean; record?: any }> {
      const pid = input.projectId || app.projectId;
      if (!pid) throw new Error("projectId is required");
      return makeRequest(HTTPMethod.POST, "/api/integrations/cloudflare/dns-sync", undefined, {
        ...input,
        projectId: pid,
      });
    },

    async purgeCache(input: { zoneId?: string; files?: string[]; projectId?: string } = {}): Promise<{ success: boolean }> {
      const pid = input.projectId || app.projectId;
      if (!pid) throw new Error("projectId is required");
      return makeRequest(HTTPMethod.POST, "/api/integrations/cloudflare/purge", undefined, {
        ...input,
        projectId: pid,
      });
    },
  },

  github: {
    async listRepos(projectId?: string): Promise<{ repos: any[] }> {
      const pid = projectId || app.projectId;
      if (!pid) throw new Error("projectId is required");
      return makeRequest(HTTPMethod.GET, "/api/integrations/github/repos", { projectId: pid });
    },

    async listBranches(owner: string, repo: string, projectId?: string): Promise<{ branches: string[] }> {
      const pid = projectId || app.projectId;
      if (!pid) throw new Error("projectId is required");
      return makeRequest(HTTPMethod.GET, "/api/integrations/github/branches", {
        projectId: pid,
        owner,
        repo,
      });
    },
  },

  stripe: {
    async registerWebhook(input: { webhookUrl?: string; projectId?: string } = {}): Promise<{
      success: boolean;
      webhookId: string;
      url: string;
    }> {
      const pid = input.projectId || app.projectId;
      if (!pid) throw new Error("projectId is required");
      return makeRequest(HTTPMethod.POST, "/api/integrations/stripe/register-webhook", undefined, {
        ...input,
        projectId: pid,
      });
    },
  },

  fusiondesk: {
    async getCustomer(): Promise<{ fusionDeskCustomerId: string | null; fusionDeskApiKey: string | null }> {
      return makeRequest(HTTPMethod.POST, "/api/integrations/fusiondesk/customer", undefined, {});
    },
  },
};
