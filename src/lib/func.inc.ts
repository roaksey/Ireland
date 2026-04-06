// ---- helper to parse non-JSON "key: value" text ----
export const parseKeyValueText = (txt: string) => {
  const obj: Record<string, any> = {};
  txt.split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*([^:#=]+)\s*[:=]\s*(.+?)\s*$/);
    if (!m) return;
    const key = m[1].trim();
    let val: any = m[2].trim();

    // try to coerce numbers / JSON
    if (/^-?\d+(\.\d+)?$/.test(val)) val = Number(val);
    else if (val === "true") val = true;
    else if (val === "false") val = false;
    else {
      try { val = JSON.parse(val); } catch { /* leave as string */ }
    }
    obj[key] = val;
  });
  return obj;
}

function getToken(): string | undefined {
  // prefer sessionStorage, fallback to localStorage
  const raw =
    (typeof sessionStorage !== "undefined" && sessionStorage.getItem("token")) ??
    (typeof localStorage !== "undefined" && localStorage.getItem("token")) ??
    undefined;

  if (!raw) return undefined;

  // strip any accidental "Bearer " prefix and extra whitespace
  const cleaned = raw.replace(/^Bearer\s+/i, "").trim();
  return cleaned.length ? cleaned : undefined;
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}
