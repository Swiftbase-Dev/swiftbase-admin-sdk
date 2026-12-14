import { app } from "../common/app";
import { makeRequest, HTTPMethod } from "../common/makerequest";

export const analytics = {
  async getProjectAnalytics(options: {
    projectId?: string;
    range?: string;
    granularity?: string;
    containers?: string | string[];
  } = {}): Promise<any> {
    const pid = options.projectId || app.projectId;
    if (!pid) throw new Error("projectId is required");
    const containerParam = Array.isArray(options.containers)
      ? options.containers.join(",")
      : options.containers;
    return makeRequest(HTTPMethod.GET, `/api/projects/${encodeURIComponent(pid)}/analytics`, {
      ...(options.range ? { range: options.range } : {}),
      ...(options.granularity ? { granularity: options.granularity } : {}),
      ...(containerParam ? { containers: containerParam } : {}),
    });
  },
};
