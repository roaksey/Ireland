import { useState } from "react";
import { ENV } from "../env";
import { authHeaders, logOutToken } from "../utils/func.inc";

export default function CreateUserPanel({ onClose }: { onClose: (created?: boolean) => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"VIEWER" | "ADMIN" | "ANALYST">("VIEWER");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);


  const submit = async () => {
    try {
      setSubmitting(true);
      setErr(null);
      const headers = authHeaders();

      const res = await fetch(`${ENV.API_BASE}/api/v2/users`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email, password, role }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        logOutToken();
        throw new Error(body?.error || `HTTP ${res.status}`);
      }

      onClose(true); // trigger refresh upstream
    } catch (e: any) {
      setErr(e.message || "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = email && password && role && !submitting;

  return (
    <div className="card flat create-card">
      <div className="title" style={{ justifyContent: "space-between", display: "flex" }}>
        <strong>Create User</strong>
        <button className="btn small ghost-alt" onClick={() => onClose(false)}>Close</button>
      </div>

      <div className="grid" style={{ gap: 12 }}>
        <label>
          <div className="small muted-alt">Email</div>
          <input className="field" type="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>

        <label>
          <div className="small muted-alt">Password</div>
          <input className="field" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>

        <label>
          <div className="small muted-alt">Role</div>
          <select className="field" value={role} onChange={(e) => setRole(e.target.value as any)}>
            <option value="VIEWER">USER</option>
            <option value="ANALYST">ANALYST</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </label>

        {err && <div className="small" style={{ color: "var(--bad)" }}>Error: {err}</div>}

        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button className="btn" onClick={() => onClose(false)} disabled={submitting}>Cancel</button>
          <button className="btn primary" onClick={submit} disabled={!canSubmit}>
            {submitting ? "Creating…" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}