import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export interface DomainInput {
  projectId?: string;
  name: string;
  type?: string;
  containerId?: string;
  serviceId?: string;
  bucketId?: string;
}

export const domains = {
  async list(projectId?: string): Promise<any[]> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/domains", { projectId: pid });
  },

  async get(id: string): Promise<any> {
    return makeRequest(HTTPMethod.GET, `/api/domains/${encodeURIComponent(id)}`);
  },

  async create(input: DomainInput): Promise<any> {
    const pid = input.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, "/api/domains", undefined, {
      ...input,
      projectId: pid,
    });
  },

  async verify(id: string): Promise<any> {
    return makeRequest(HTTPMethod.POST, `/api/domains/${encodeURIComponent(id)}/verify`, undefined, {});
  },

  async delete(id: string): Promise<void> {
    await makeRequest(HTTPMethod.DELETE, `/api/domains/${encodeURIComponent(id)}`);
  },
};
