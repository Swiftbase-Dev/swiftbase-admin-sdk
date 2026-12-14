import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export interface ContainerInput {
  projectId?: string;
  name: string;
  description?: string;
  domain?: string;
  registryUrl?: string;
  imageVersion?: string;
  registryAuth?: boolean;
  registryUsername?: string;
  registryPassword?: string;
  port?: number;
  ports?: Array<{ port: number; type?: "internal" | "external"; externalPort?: number }>;
  cpu?: number;
  memory?: string;
  maxInstances?: number;
  configId?: string;
  volumeSizeGB?: number;
  volumeMountPath?: string;
  gitProvider?: "github";
  gitRepoOwner?: string;
  gitRepoName?: string;
  gitBranch?: string;
  gitRootDir?: string;
  gitDockerfilePath?: string;
  gitAutoDeploy?: boolean;
}

export const containers = {
  async list(projectId?: string): Promise<any[]> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/containers", { projectId: pid });
  },

  async get(id: string): Promise<any> {
    return makeRequest(HTTPMethod.GET, `/api/containers/${encodeURIComponent(id)}`);
  },

  async create(input: ContainerInput): Promise<any> {
    const pid = input.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, "/api/containers", undefined, {
      ...input,
      projectId: pid,
    });
  },

  async update(id: string, input: Partial<ContainerInput>): Promise<any> {
    return makeRequest(
      HTTPMethod.PUT,
      `/api/containers/${encodeURIComponent(id)}`,
      undefined,
      input
    );
  },

  async delete(id: string): Promise<void> {
    await makeRequest(HTTPMethod.DELETE, `/api/containers/${encodeURIComponent(id)}`);
  },

  async start(id: string): Promise<any> {
    return makeRequest(HTTPMethod.POST, `/api/containers/${encodeURIComponent(id)}/start`, undefined, {});
  },

  async stop(id: string): Promise<any> {
    return makeRequest(HTTPMethod.POST, `/api/containers/${encodeURIComponent(id)}/stop`, undefined, {});
  },

  async restart(id: string): Promise<any> {
    return makeRequest(HTTPMethod.POST, `/api/containers/${encodeURIComponent(id)}/restart`, undefined, {});
  },

  async releases(id: string): Promise<any[]> {
    return makeRequest(HTTPMethod.GET, `/api/containers/${encodeURIComponent(id)}/releases`);
  },

  async rollback(id: string, releaseId: string): Promise<any> {
    return makeRequest(HTTPMethod.POST, `/api/containers/${encodeURIComponent(id)}/rollback`, undefined, {
      releaseId,
    });
  },

  async redeployGit(id: string): Promise<{ success: boolean; releaseId: string; commitSha: string; branch: string }> {
    return makeRequest(HTTPMethod.POST, `/api/containers/${encodeURIComponent(id)}/redeploy-git`, undefined, {});
  },
};
