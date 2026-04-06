export function getToken(): string | undefined {
    const raw =
      (typeof sessionStorage !== "undefined" && sessionStorage.getItem("token")) ??
      (typeof localStorage !== "undefined" && localStorage.getItem("token")) ??
      undefined;
    if (!raw) return undefined;
    const cleaned = raw.replace(/^Bearer\s+/i, "").trim();
    return cleaned.length ? cleaned : undefined;
  }

export function authHeaders(): Record<string, string> {
    const token = getToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
}

export function logOutToken(redirect: boolean = true) {
  try {
    if (typeof window !== "undefined") {
      // Clear browser storage
      try {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
        localStorage.removeItem("role");
        localStorage.removeItem("token");
      } catch {}
      try {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
        localStorage.removeItem("role");
        localStorage.removeItem("token");
      } catch {}

      if (redirect) {
        window.location.replace("/");
      }
    }
  } catch (e) {
    console.error("Error during logout:", e);
  }
}


export function formatIsoUS(iso?: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short", // "Oct"
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,   // AM/PM format
  });
}

export function capitalizeWords(str: string): string {
  return str
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function specialCharacterRemove(anyThing: any): string {
  const text = String(anyThing);
  if (text == null) return "";

  const spaced = String(text).replace(/[^\p{L}\p{N}&]+/gu, " ").trim();
  if (!spaced) return "";

  const titleToken = (token: string) =>
    token
      .split("&")
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ""))
      .join("&");

  return spaced
    .split(/\s+/)
    .map(titleToken)
    .join(" ");
}

export function formatJsonReadable(value: any, indent = 0): string {
  const pad = "&nbsp;".repeat(indent * 2);

  // ✅ handle null/undefined first
  if (value === null) return `<span class="value">null</span>`;
  if (value === undefined) return `<span class="value">undefined</span>`;

  if (typeof value === "string") {
    // optional: escape HTML to avoid breaking DOM if string contains "<"
    const safe = value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<span class="value">${safe}</span>`;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return `<span class="value">${String(value)}</span>`;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return `<span class="value">[]</span>`;

    return value
      .map((item) => `${pad}- ${formatJsonReadable(item, indent + 1)}`)
      .join("<br/>");
  }

  // ✅ only treat non-null objects as objects
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, any>);
    if (entries.length === 0) return `<span class="value">{}</span>`;

    return entries
      .map(([key, val]) => {
        const isNested = val !== null && val !== undefined && typeof val === "object";

        if (isNested) {
          return `${pad}<strong>${key}:</strong><br/>${formatJsonReadable(val, indent + 1)}`;
        }

        return `${pad}<strong>${key}:</strong> ${formatJsonReadable(val, indent + 1)}`;
      })
      .join("<br/>");
  }

  return `<span class="value">${String(value)}</span>`;
}

