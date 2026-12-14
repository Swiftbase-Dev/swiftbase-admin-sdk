import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export const projects = {
  async listMembers(projectId?: string): Promise<{ members: any[]; invites: any[]; accessRequests: any[] }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, `/api/projects/${encodeURIComponent(pid)}/members`);
  },

  async addMember(
    email: string,
    role: "editor" | "viewer" = "viewer",
    projectId?: string
  ): Promise<any> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, `/api/projects/${encodeURIComponent(pid)}/members`, undefined, {
      email,
      role,
    });
  },

  async updateMemberRole(
    memberId: string,
    role: "editor" | "viewer",
    projectId?: string
  ): Promise<{ success: boolean }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(
      HTTPMethod.PATCH,
      `/api/projects/${encodeURIComponent(pid)}/members/${encodeURIComponent(memberId)}`,
      undefined,
      { role }
    );
  },

  async removeMember(memberId: string, projectId?: string): Promise<{ success: boolean }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(
      HTTPMethod.DELETE,
      `/api/projects/${encodeURIComponent(pid)}/members/${encodeURIComponent(memberId)}`
    );
  },

  async revokeInvite(inviteId: string, projectId?: string): Promise<{ success: boolean }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(
      HTTPMethod.DELETE,
      `/api/projects/${encodeURIComponent(pid)}/invites/${encodeURIComponent(inviteId)}`
    );
  },

  async approveAccessRequest(
    inviteId: string,
    role: "editor" | "viewer",
    projectId?: string
  ): Promise<{ success: boolean; role: string }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(
      HTTPMethod.POST,
      `/api/projects/${encodeURIComponent(pid)}/invites/${encodeURIComponent(inviteId)}/approve`,
      undefined,
      { role }
    );
  },

  async getAuditLogs(options: {
    projectId?: string;
    page?: number;
    limit?: number;
    q?: string;
    action?: string;
    entity?: string;
  } = {}): Promise<any> {
    const pid = options.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/projects/audit-logs", {
      projectId: pid,
      ...(options.page ? { page: String(options.page) } : {}),
      ...(options.limit ? { limit: String(options.limit) } : {}),
      ...(options.q ? { q: options.q } : {}),
      ...(options.action ? { action: options.action } : {}),
      ...(options.entity ? { entity: options.entity } : {}),
    });
  },

  async getNotifications(projectId?: string): Promise<any[]> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/projects/notifications", { projectId: pid });
  },

  async markNotificationsRead(projectId?: string): Promise<void> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    await makeRequest(HTTPMethod.POST, "/api/projects/notifications/read", undefined, {
      projectId: pid,
    });
  },
};
