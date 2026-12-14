import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export interface CacheEntry {
  key: string;
  value: string;
  ttl: number;
}

export interface CacheStats {
  usedMemory: string;
  totalKeys: number;
  connectedClients: number;
  uptime: number;
}

export interface CacheGetResult {
  key: string;
  value: string | null;
  ttl: number;
  exists: boolean;
}

export const cache = {
  async get(key: string, projectId?: string): Promise<CacheGetResult> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/cache", {
      projectId: pid,
      key,
    });
  },

  async getJson<T = any>(key: string, projectId?: string): Promise<T | null> {
    const res = await cache.get(key, projectId);
    if (!res.exists || res.value === null || res.value === undefined) return null;
    try {
      return JSON.parse(res.value) as T;
    } catch {
      return null;
    }
  },

  async set(
    key: string,
    value: string,
    ttlSeconds?: number,
    projectId?: string
  ): Promise<{ success: boolean; key: string; value: string; ttl?: number }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, "/api/cache", undefined, {
      projectId: pid,
      key,
      value,
      ...(ttlSeconds !== undefined ? { ttl: ttlSeconds } : {}),
    });
  },

  async setJson(
    key: string,
    value: unknown,
    ttlSeconds?: number,
    projectId?: string
  ): Promise<{ success: boolean; key: string; value: string; ttl?: number }> {
    return cache.set(key, JSON.stringify(value), ttlSeconds, projectId);
  },

  async delete(key: string, projectId?: string): Promise<{ success: boolean }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.DELETE, "/api/cache", {
      projectId: pid,
      key,
    });
  },

  async bulkDelete(keys: string[], projectId?: string): Promise<{ success: boolean }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.POST, "/api/cache/bulk-delete", undefined, {
      projectId: pid,
      keys,
    });
  },

  async list(projectId?: string): Promise<{ keys: CacheEntry[]; stats: CacheStats }> {
    const pid = projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    return makeRequest(HTTPMethod.GET, "/api/cache", { projectId: pid });
  },
};
