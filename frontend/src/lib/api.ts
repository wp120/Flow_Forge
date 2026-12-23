// Leave empty in production: vercel.json proxies /api/* and /health to the Render backend.
// For local Vite dev, set VITE_API_BASE_URL=http://localhost:3001 in .env.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(
  /\/+$/,
  "",
);

function apiUrl(input: string) {
  return `${API_BASE_URL}${input.startsWith("/") ? input : `/${input}`}`;
}

const HEALTH_POLL_INTERVAL_MS = 5000;
const HEALTH_REQUEST_TIMEOUT_MS = 4500;
const HEALTH_WAIT_TIMEOUT_MS = 120000;

export class BackendUnavailableError extends Error {
  constructor() {
    super("The server is taking longer than usual to start.");
    this.name = "BackendUnavailableError";
  }
}

async function isBackendHealthy(signal: AbortSignal) {
  try {
    const response = await fetch(apiUrl("/health"), {
      cache: "no-store",
      credentials: "omit",
      signal,
    });
    if (!response.ok) return false;
    const data = await response.json().catch(() => null);
    return data?.status === "ok";
  } catch {
    return false;
  }
}

export async function waitForBackend() {
  const deadline = Date.now() + HEALTH_WAIT_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => controller.abort(),
      HEALTH_REQUEST_TIMEOUT_MS,
    );

    try {
      if (await isBackendHealthy(controller.signal)) return;
    } finally {
      window.clearTimeout(timer);
    }

    const wait = Math.min(
      HEALTH_POLL_INTERVAL_MS,
      deadline - Date.now(),
      Math.max(0, HEALTH_POLL_INTERVAL_MS - (Date.now() - startedAt)),
    );
    if (wait > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, wait));
    }
  }

  throw new BackendUnavailableError();
}

export async function apiFetch<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(input), {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message ?? "Request failed.");
  }

  return data as T;
}

export async function apiUpload<T>(input: string, body: FormData): Promise<T> {
  const response = await fetch(apiUrl(input), {
    method: "POST",
    credentials: "include",
    body,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message ?? "Upload request failed.");
  return data as T;
}
