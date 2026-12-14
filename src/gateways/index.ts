import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export interface GatewayInput {
  projectId?: string;
  name: string;
  description?: string;
  domain: string;
  enabled?: boolean;
  forceHttps?: boolean;
  corsEnabled?: boolean;
  corsOrigins?: string[];
  corsMethods?: string[];
  corsHeaders?: string[];
  corsAllowCredentials?: boolean;
  corsMaxAge?: number;
  securityHeadersEnabled?: boolean;
  compressionEnabled?: boolean;
  defaultRateLimitRpm?: number;
  defaultMaxBodySizeMb?: number;
  ipAllowList?: string[];
}

export interface GatewayRouteInput {
  pathPrefix: string;
  methods?: string[];
  containerId: string;
  stripPrefix?: boolean;
  enabled?: boolean;
  authMode?: "none" | "users" | "services" | "both";
  authRules?: {
    allowedRoles?: string[];
    roleMatch?: "any" | "all";
    requiredPermissions?: string[];
    permissionMatch?: "any" | "all";
    allowedServiceIds?: string[];
  };
  rateLimitRpm?: number;
}

export const gateways = {
  async list(projectId?: string): Promise<any[]> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/gateways", { projectId: pid });
  },

  async create(input: GatewayInput): Promise<any> {
    const pid = input.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, "/api/gateways", undefined, {
      ...input,
      projectId: pid,
    });
  },

  async update(id: string, input: Partial<GatewayInput>): Promise<any> {
    return makeRequest(HTTPMethod.PUT, `/api/gateways/${encodeURIComponent(id)}`, undefined, input);
  },

  async delete(id: string): Promise<void> {
    await makeRequest(HTTPMethod.DELETE, `/api/gateways/${encodeURIComponent(id)}`);
  },

  async addRoute(gatewayId: string, route: GatewayRouteInput): Promise<any> {
    return makeRequest(
      HTTPMethod.POST,
      `/api/gateways/${encodeURIComponent(gatewayId)}/routes`,
      undefined,
      route
    );
  },

  async updateRoute(gatewayId: string, routeId: string, route: Partial<GatewayRouteInput>): Promise<any> {
    return makeRequest(
      HTTPMethod.PUT,
      `/api/gateways/${encodeURIComponent(gatewayId)}/routes/${encodeURIComponent(routeId)}`,
      undefined,
      route
    );
  },

  async deleteRoute(gatewayId: string, routeId: string): Promise<void> {
    await makeRequest(
      HTTPMethod.DELETE,
      `/api/gateways/${encodeURIComponent(gatewayId)}/routes/${encodeURIComponent(routeId)}`
    );
  },
};
