import type { CommonsData, CreateEditionRequest, Edition, Neighbor } from "./shared/types";

export interface PressStatus {
  pressesOpen: boolean;
  editorModel: string;
  message: string;
  sonnetLeftToday?: number;
  creditsSpentThisMonth?: number;
  creditBudget?: number;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const FORCE_MOCK = import.meta.env.VITE_MOCK === "1";
let fellBack = false;

/** Fixtures are loaded lazily so they never weigh on the production bundle unless needed. */
const fixtures = () => import("./fixtures");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
  });
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) {
    // Vite dev server answers unknown /api paths with index.html: treat as "no backend".
    throw new ApiError(res.status === 200 ? 599 : res.status, "No API available");
  }
  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, (data && (data.message || data.error)) || `Request failed (${res.status})`);
  return data as T;
}

/** Serve fixtures when VITE_MOCK=1, or in dev when the API is unreachable. */
async function withMock<T>(real: () => Promise<T>, mock: () => Promise<T>): Promise<T> {
  if (FORCE_MOCK || fellBack) return mock();
  try {
    return await real();
  } catch (err) {
    const unreachable = !(err instanceof ApiError) || err.status === 599 || err.status === 404 && import.meta.env.DEV;
    if (import.meta.env.DEV && unreachable) {
      fellBack = true;
      console.info("[annotated-year] API unreachable, serving fixtures");
      return mock();
    }
    throw err;
  }
}

export const isMock = () => FORCE_MOCK || fellBack;

export function getSamples(): Promise<CommonsData["recent"]> {
  return withMock(
    () => request("/api/samples"),
    async () => (await fixtures()).commons.recent,
  );
}

export function getEdition(slug: string): Promise<Edition> {
  return withMock(
    () => request(`/api/editions/${encodeURIComponent(slug)}`),
    async () => {
      const e = (await fixtures()).mockGet(slug);
      if (!e) throw new ApiError(404, "No edition by that name has been printed.");
      return e;
    },
  );
}

export async function getNeighbor(slug: string): Promise<Neighbor | null> {
  if (isMock()) return null;
  try {
    const r = await request<{ neighbor: Neighbor | null }>(`/api/editions/${encodeURIComponent(slug)}/neighbor`);
    return r.neighbor;
  } catch {
    return null;
  }
}

export function createEdition(body: CreateEditionRequest): Promise<{ slug: string }> {
  return withMock(
    () => request("/api/editions", { method: "POST", body: JSON.stringify(body) }),
    async () => (await fixtures()).mockCreate(body),
  );
}

export function saveQuiz(slug: string, score: number, total: number): Promise<{ best: { score: number; total: number } }> {
  return withMock(
    () => request(`/api/editions/${encodeURIComponent(slug)}/quiz`, { method: "POST", body: JSON.stringify({ score, total }) }),
    async () => ({ best: { score, total } }),
  );
}

export function getCommons(): Promise<CommonsData> {
  return withMock(
    () => request("/api/commons"),
    async () => (await fixtures()).commons,
  );
}

export function getStatus(): Promise<PressStatus> {
  return withMock(
    () => request("/api/status"),
    async () => (await fixtures()).status,
  );
}

/** Featured edition for the landing hero: a full sample edition. */
export async function getFeatured(slug = "the-builder"): Promise<Edition> {
  return getEdition(slug);
}
