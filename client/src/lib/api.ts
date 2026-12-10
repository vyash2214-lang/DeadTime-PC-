/** Thin fetch wrapper for the DeadTime auth + cloud-save API (same-origin, cookie session). */
export type ApiUser = { id: string; email: string; displayName: string };
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

async function call<T>(method: string, path: string, body?: unknown, keepalive = false): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`/api${path}`, {
      method, credentials: "same-origin", keepalive,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, status: res.status, error: (json as { error?: string }).error ?? "Something went wrong." };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, status: 0, error: "Can't reach the DeadTime server. Check your connection and try again." };
  }
}

export const api = {
  me: () => call<{ user: ApiUser | null }>("GET", "/auth/me"),
  register: (email: string, password: string, remember: boolean) => call<{ user: ApiUser }>("POST", "/auth/register", { email, password, remember }),
  login: (email: string, password: string, remember: boolean) => call<{ user: ApiUser }>("POST", "/auth/login", { email, password, remember }),
  logoutAll: () => call<{ ok: true }>("POST", "/auth/logout-all", {}),
  logout: () => call<{ ok: true }>("POST", "/auth/logout", {}),
  changePassword: (current: string, next: string) => call<{ ok: true }>("POST", "/auth/change-password", { current, next }),
  loadSave: () => call<{ data: unknown; updatedAt: number }>("GET", "/save"),
  putSave: (data: unknown, keepalive = false) => call<{ ok: true; updatedAt: number }>("PUT", "/save", { data }, keepalive),
};

export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return "At least 8 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Mix letters and numbers.";
  return null;
}
export function passwordStrength(pw: string): 0 | 1 | 2 | 3 {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score++;
  if (pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)) score++;
  return score as 0 | 1 | 2 | 3;
}
