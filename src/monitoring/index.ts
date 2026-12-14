import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export interface UptimeCheckInput {
  projectId?: string;
  name: string;
  url: string;
  method?: string;
  frequency?: number;
  alertEmails?: string[];
  enabled?: boolean;
}

export interface StatusPageInput {
  projectId?: string;
  name: string;
  slug?: string;
  description?: string;
  isPublic?: boolean;
  containerIds?: string[];
  uptimeCheckIds?: string[];
}

export const monitoring = {
  async listChecks(projectId?: string): Promise<any[]> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/monitoring/uptime-checks", { projectId: pid });
  },

  async getCheck(id: string): Promise<any> {
    return makeRequest(HTTPMethod.GET, `/api/monitoring/uptime-checks/${encodeURIComponent(id)}`);
  },

  async createCheck(input: UptimeCheckInput): Promise<any> {
    const pid = input.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, "/api/monitoring/uptime-checks", undefined, {
      ...input,
      projectId: pid,
    });
  },

  async updateCheck(id: string, input: Partial<UptimeCheckInput>): Promise<any> {
    return makeRequest(
      HTTPMethod.PUT,
      `/api/monitoring/uptime-checks/${encodeURIComponent(id)}`,
      undefined,
      input
    );
  },

  async deleteCheck(id: string): Promise<void> {
    await makeRequest(HTTPMethod.DELETE, `/api/monitoring/uptime-checks/${encodeURIComponent(id)}`);
  },

  async listStatusPages(projectId?: string): Promise<any[]> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/monitoring/status-pages", { projectId: pid });
  },

  async getStatusPage(id: string): Promise<any> {
    return makeRequest(HTTPMethod.GET, `/api/monitoring/status-pages/${encodeURIComponent(id)}`);
  },

  async createStatusPage(input: StatusPageInput): Promise<any> {
    const pid = input.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, "/api/monitoring/status-pages", undefined, {
      ...input,
      projectId: pid,
    });
  },

  async updateStatusPage(id: string, input: Partial<StatusPageInput>): Promise<any> {
    return makeRequest(
      HTTPMethod.PUT,
      `/api/monitoring/status-pages/${encodeURIComponent(id)}`,
      undefined,
      input
    );
  },

  async deleteStatusPage(id: string): Promise<void> {
    await makeRequest(HTTPMethod.DELETE, `/api/monitoring/status-pages/${encodeURIComponent(id)}`);
  },

  async getLogs(options: {
    projectId?: string;
    entities?: string;
    levels?: string;
    limit?: number;
    search?: string;
  } = {}): Promise<any> {
    const pid = options.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/monitoring/logs", {
      projectId: pid,
      ...(options.entities ? { entities: options.entities } : {}),
      ...(options.levels ? { levels: options.levels } : {}),
      ...(options.limit ? { limit: String(options.limit) } : {}),
      ...(options.search ? { search: options.search } : {}),
    });
  },

  async deleteLogs(projectId?: string): Promise<any> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.DELETE, "/api/monitoring/logs", { projectId: pid });
  },
};
