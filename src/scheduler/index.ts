import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export interface ScheduleInput {
  projectId?: string;
  name: string;
  description?: string;
  cron: string;
  timezone?: string;
  containerId?: string;
  path?: string;
  method?: string;
  headers?: Array<{ key: string; value: string }> | Record<string, string>;
  body?: string;
  active?: boolean;
  tags?: string[];
}

export const scheduler = {
  async list(projectId?: string): Promise<any[]> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/scheduler/schedules", { projectId: pid });
  },

  async get(id: string): Promise<any> {
    return makeRequest(HTTPMethod.GET, `/api/scheduler/schedules/${encodeURIComponent(id)}`);
  },

  async create(input: ScheduleInput): Promise<any> {
    const pid = input.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, "/api/scheduler/schedules", undefined, {
      ...input,
      projectId: pid,
    });
  },

  async update(id: string, input: Partial<ScheduleInput>): Promise<any> {
    return makeRequest(
      HTTPMethod.PUT,
      `/api/scheduler/schedules/${encodeURIComponent(id)}`,
      undefined,
      input
    );
  },

  async setStatus(id: string, active: boolean): Promise<any> {
    return makeRequest(
      HTTPMethod.PUT,
      `/api/scheduler/schedules/${encodeURIComponent(id)}/status`,
      undefined,
      { active }
    );
  },

  async delete(id: string): Promise<void> {
    await makeRequest(HTTPMethod.DELETE, `/api/scheduler/schedules/${encodeURIComponent(id)}`);
  },
};
