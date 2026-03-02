const BASE = import.meta.env.VITE_API_URL ?? "/api/v1";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: { error?: string; message?: string }
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    message?: string;
  };

  if (!res.ok) {
    throw new ApiError(
      body.message ?? body.error ?? res.statusText,
      res.status,
      body
    );
  }

  return body as T;
}

export interface CreateLinkPayload {
  targetUrl: string;
  slug?: string;
}

export interface Link {
  id: string;
  slug: string;
  targetUrl: string;
}

export interface LinkStats {
  totalClicks: number;
}

export interface DailyStat {
  date: string;
  clicks: number;
}

export interface DashboardLink {
  id: string;
  slug: string;
  targetUrl: string;
  totalClicks: number;
  dailyClicks: DailyStat[];
}

export async function createLink(payload: CreateLinkPayload): Promise<Link> {
  return request<Link>("/links", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listLinks(): Promise<Link[]> {
  const data = await request<Link[] | { data?: Link[] }>("/links");
  const list = Array.isArray(data) ? data : (data?.data ?? []);
  return list.map((item: Link & { url?: string }) => ({
    id: item.id,
    slug: item.slug,
    targetUrl: item.targetUrl ?? item.url ?? "",
  }));
}

export async function getLinkStats(id: string): Promise<LinkStats> {
  return request<LinkStats>(`/links/${id}/stats`);
}

export async function getLinkDailyStats(id: string): Promise<DailyStat[]> {
  return request<DailyStat[]>(`/links/${id}/stats/daily`);
}

export async function deleteLink(id: string): Promise<void> {
  return request<void>(`/links/${id}`, { method: "DELETE" });
}
