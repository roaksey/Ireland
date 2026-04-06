import { useEffect, useMemo, useRef, useState } from "react";
import PortfolioIRRLine from "../components/charts/PortfolioIRRLine";
import RiskBreakdownBar from "../components/charts/RiskBreakdownBar";
import RecoveryDoughnut from "../components/charts/RecoveryDoughnut";
import CreateContractCard from "./CreateContractCard";
import CreateUserPanel from "./CreateUserPanel";
import { ENV } from "../env";
import { authHeaders, logOutToken, specialCharacterRemove } from "../utils/func.inc";
import { useSEO } from "../utils/seo";

type ExecStatus = "idle" | "queued" | "running" | "completed" | "failed";
type RunInfo = { status: ExecStatus; progress: number };

// --- Map backend processing_status -> progress % ---
const statusToPct: Record<string, number> = {
  created: 0,
  upload_token_issued: 5,
  upload_initiated: 8,
  uploaded: 10,
  ingest_started: 12,
  text_extracted: 15,
  queued_for_analysis: 20,
  analysis_started: 25,
  sourcing_contract_data: 28,
  creating_contract_data: 32,
  reading_contract_data: 36,
  uploading_contract: 38,
  analyzing_contract_now: 45,
  llm_analysing_contract: 70,
  detection_running: 40,
  decision_running: 85,
  monitoring_enrolled: 95,
  analysis_completed: 100,
  analysis_failed: 100,
  error_llm_analysing_contract: 100,
};

const STATUS_KEYS = new Set(Object.keys(statusToPct));
const RUNNING_STATUSES = new Set([
  "ingest_started",
  "text_extracted",
  "queued_for_analysis",
  "analysis_started",
  "detection_running",
  "decision_running",
  "monitoring_enrolled",
  "sourcing_contract_data",
  "creating_contract_data",
  "reading_contract_data",
  "uploading_contract",
  "analyzing_contract_now",
  "llm_analysing_contract",
]);
const TERMINAL_STATUSES = new Set(["analysis_completed", "analysis_failed", "error_llm_analysing_contract"]);
const isKnownStatus = (s?: string): s is keyof typeof statusToPct =>
  typeof s === "string" && STATUS_KEYS.has(s);
const isRunningStatus = (s?: string) => !!s && RUNNING_STATUSES.has(s);
const isTerminalStatus = (s?: string) => !!s && TERMINAL_STATUSES.has(s);

const formatStatus = (s?: string): string => {
  if (typeof s !== "string") return "—";
  const words = s.replace(/_/g, " ").split(" ");
  return words
    .map((w) => (w.toLowerCase() === "llm" ? "LLM" : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");
};

// Normalize any object/shape into a status string if present
function normalizeStatusValue(x: any): string | undefined {
  if (!x) return undefined;
  if (typeof x === "string") return x;
  return (
    x.status ??
    x.processing_status ??
    x.processingStatus ??
    x?.contract?.processing_status ??
    x?.contract?.status
  );
}

type ApiContract = {
  id: string;
  name: string;
  status?: string;
  updatedAt?: string;
  createdAt?: string;
};
type ApiListResponse = {
  page: number;
  page_size: number;
  total: number;
  items: ApiContract[];
};

type UpdateUserArgs = { user_id: string; status: boolean };

type UserRow = {
  _id: string;
  email: string;
  role: "ADMIN" | "USER" | "ANALYST" | string;
  status: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export default function Dashboard() {
  const irrSeries = useMemo(
    () => [
      { x: "Jan", y: 14.2 },
      { x: "Mar", y: 15.9 },
      { x: "May", y: 17.6 },
      { x: "Jul", y: 18.1 },
      { x: "Sep", y: 18.9 },
    ],
    []
  );

  // ===== Contracts state =====
  const [contracts, setContracts] = useState<ApiContract[]>([]);
  const [runs, setRuns] = useState<Record<string, RunInfo>>({});
  const [loading, setLoading] = useState(false);
  const [qContracts, setQContracts] = useState("");
  const [pageContracts, setPageContracts] = useState(1);
  const [pageSizeContracts, setPageSizeContracts] = useState(5);
  const [totalContracts, setTotalContracts] = useState(0);
  const totalPagesContracts = Math.max(1, Math.ceil(totalContracts / pageSizeContracts));
  const gotoContracts = (p: number) =>
    setPageContracts(Math.min(Math.max(1, p), totalPagesContracts));

  // create contract side panel
  const [showCreateContract, setShowCreateContract] = useState(false);

  // ===== Users state (separate) =====
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [errUsers, setErrUsers] = useState<string | null>(null);

  const [qUsers, setQUsers] = useState("");
  const [pageUsers, setPageUsers] = useState(1);
  const [pageSizeUsers, setPageSizeUsers] = useState(10);

  const filteredUsers = useMemo(() => {
  const list = Array.isArray(users) ? users : [];
  const n = qUsers.trim().toLowerCase();
  if (!n) return list;
    return list.filter(
      (u) =>
        u.email.toLowerCase().includes(n) ||
        (u.role || "").toLowerCase().includes(n) ||
        u._id.toLowerCase().includes(n)
    );
  }, [qUsers, users]);

  const totalUsers = Array.isArray(filteredUsers) ? filteredUsers.length : 0;
  const totalPagesUsers = Math.max(1, Math.ceil(totalUsers / pageSizeUsers));
  const pageUsersClamped = Math.min(pageUsers, totalPagesUsers);

  const pagedUsers = useMemo(() => {
    const list = Array.isArray(filteredUsers) ? filteredUsers : [];
    const start = (pageUsersClamped - 1) * pageSizeUsers;
    return list.slice(start, start + pageSizeUsers);
  }, [filteredUsers, pageUsersClamped, pageSizeUsers]);

  useSEO({
    title: "Launch App",
    description:
      "Access the SAI-CRS user dashboard to manage contract analyses, review financial insights, and monitor institutional-grade compliance reports.",
    siteName: "SAI-CRS",
  });

  useEffect(() => {
    if (errUsers) {
      const timer = setTimeout(() => {
        setErrUsers(null);
      }, 5000);

      return () => clearTimeout(timer); // cleanup if component unmounts
    }
  }, [errUsers]);

  // create user side panel
  const [showCreateUser, setShowCreateUser] = useState(false);

  // ===== Misc =====
  const role: string | null = localStorage.getItem("role");
  const softTimers = useRef<Record<string, number | undefined>>({});
  const statusPollers = useRef<Record<string, number | undefined>>({});

  function formatDateTime(s?: string) {
    try {
      return s ? new Date(s).toLocaleString() : "—";
    } catch {
      return "—";
    }
  }

  // ===== API calls =====
  const getContracts = (signal?: AbortSignal) => {
    const params = new URLSearchParams({
      page: String(pageContracts),
      page_size: String(pageSizeContracts),
    });
    if (qContracts.trim()) params.set("q", qContracts.trim());

    setLoading(true);
    const headers = authHeaders();
    fetch(`${ENV.API_BASE}/api/v2/contracts?${params.toString()}`, {
      headers,
      credentials: "include",
      signal,
      cache: "no-store",
    })
      .then(async (res) => {
        if (res.status === 401) {
          logOutToken();
          throw new Error("Unauthorized");
        }
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          logOutToken();
          throw new Error(j?.error || `Failed to load contracts (${res.status})`);
        }
        return res.json() as Promise<ApiListResponse>;
      })
      .then((data) => {
        const items = (Array.isArray(data.items) ? data.items : []).map((c: any) => ({
          ...c,
          status: normalizeStatusValue(c) ?? c.status,
        }));
        setContracts(items);
        setTotalContracts(data.total ?? items.length);
        setRuns((prev) => {
          const next = { ...prev };
          for (const c of items) if (!next[c.id]) next[c.id] = { status: "idle", progress: 0 };
          return next;
        });
      })
      .catch((err: any) => {
        console.log(err);
      })
      .finally(() => setLoading(false));
  };

  const fetchUsers = async () => {
    try {
      setErrUsers(null);
      setLoadingUsers(true);
      const headers = authHeaders();
      const res = await fetch(`${ENV.API_BASE}/api/v2/users`, {
        headers,
        credentials: "include",
        cache: "no-store",
      });
      if (res.status === 401) {
        logOutToken();
        throw new Error("Unauthorized");
      }
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}));
        logOutToken();
        throw new Error(msg?.error || `HTTP ${res.status}`);
      }
      const data: UserRow[] = await res.json();
      setUsers(data || []);
    } catch (e: any) {
      setErrUsers(e.message || "Failed to load users");
      // console.log(e.message || "Failed to load users");
    } finally {
      setLoadingUsers(false);
    }
  };

  const updateUser = async ({ user_id, status }: UpdateUserArgs) => {
    try {
      const headers = { ...authHeaders(), "Content-Type": "application/json" };

      const res = await fetch(`${ENV.API_BASE}/api/v2/user`, {
        method: "PATCH",
        headers,
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({ user_id, status }), // <-- use userId
      });

      if (res.status === 401) {
        logOutToken();
        throw new Error("Unauthorized");
      }
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}));
        throw new Error(msg?.error || `HTTP ${res.status}`);
      }

      const payload = await res.json().catch(() => null);

      // Case A: endpoint returns full list
      if (Array.isArray(payload)) {
        setUsers(payload);
        return;
      }

      // Case B: endpoint returns { user } or a single user
      const updatedUser = payload?.user ?? payload;
      if (updatedUser && updatedUser._id) {
        setUsers(prev => Array.isArray(prev)
          ? prev.map(u => (u._id === updatedUser._id ? updatedUser : u))
          : prev
        );
        return;
      }

      // Fallback: if unsure, refetch
      await fetchUsers();
    } catch (e: any) {
      const message = e?.message || "Failed to update user";
      setErrUsers(message);
      // console.log(message);
    }
  };


  // ----------- Effects -----------
  useEffect(() => {
    const controller = new AbortController();
    getContracts(controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageContracts, pageSizeContracts, qContracts]);

  useEffect(() => {
    const anyRunningBackend = contracts.some((c) => isRunningStatus(c.status));
    const anyLocalRunning = Object.values(runs).some((r) => r.status === "queued" || r.status === "running");
    const shouldPoll = anyRunningBackend || anyLocalRunning;
    if (!shouldPoll) return;

    const intId = window.setInterval(() => {
      const controller = new AbortController();
      getContracts(controller.signal);
    }, 1000);

    return () => window.clearInterval(intId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contracts, runs]);

  useEffect(() => {
    if (role === "ADMIN") fetchUsers();
    return () => {
      Object.values(softTimers.current).forEach((t) => t && clearInterval(t));
      Object.values(statusPollers.current).forEach((t) => t && clearInterval(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const twoColUsers: React.CSSProperties = showCreateUser
  ? { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, alignItems: "start" }
  : {};

  // ----------- UI helpers -----------
  function StatusCell({ label, progress }: { label: string; progress: number }) {
    return (
      <div>
        <div className="muted-alt small" style={{ marginBottom: 6 }}>
          {label}… {Math.floor(progress)}%
        </div>
        <div className="progress-flat">
          <div className="progress-flat__bar" style={{ width: `${Math.floor(progress)}%` }} />
        </div>
      </div>
    );
  }

  const MOCK_PORTFOLIO = {
    riskByVertical: [
      { label: "Insurance", value: 28 },
      { label: "Municipal", value: 22 },
      { label: "Financial Services", value: 31 },
      { label: "General", value: 19 },
    ],
    potentialRecoveriesEUR: 12_500_000,
  };

  // ----------- RENDER -----------
  return (
    <main className="content whitebg full-bleed">
      {/* Toolbar */}
      <div className="card" style={{ justifyContent: "space-between", padding: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2 style={{ margin: 0 }}>Workspace</h2>
        </div>
        <div className="muted-alt small">Always-on: risk &amp; recovery monitoring</div>
      </div>

      {/* Contracts + Create side box */}
      <section className={showCreateContract ? "divide-2" : "divide-3"} style={{ marginTop: 16 }}>

        {/* RIGHT: Create contract panel */}
        {showCreateContract && <CreateContractCard onClose={() => { setShowCreateContract(false); getContracts(); }} />}

        {/* LEFT: Contracts table */}
        <div className="card flat">
          <div className="title" style={{ justifyContent: "space-between", display: "flex" }}>
            <strong>Contracts</strong>
            <div style={{ display: "flex", gap: 2, marginRight: "20px" }}>
              <button className="btn small primary pointer" onClick={() => setShowCreateContract(true)}>
                + Create contract
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="table-toolbar">
              <div className="muted-alt small" style={{ flex: "0 0 auto" }}>
                {totalContracts} Total
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 8,
                  flex: "1 1 auto",
                  justifyContent: "flex-end",
                  minWidth: 180,
                }}
              >
                <input
                  className="field"
                  placeholder="Search name or ID…"
                  value={qContracts}
                  onChange={(e) => {
                    setQContracts(e.target.value);
                    setPageContracts(1);
                  }}
                  style={{
                    flex: "1 1 160px",
                    minWidth: 140,
                    maxWidth: 260,
                  }}
                />

                <div
                  className="table-pagesize"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <label
                    className="small muted-alt"
                    htmlFor="ps-contracts"
                    style={{ whiteSpace: "nowrap" }}
                  >
                    Rows
                  </label>
                  <select
                    id="ps-contracts"
                    value={pageSizeContracts}
                    onChange={(e) => {
                      setPageSizeContracts(Number(e.target.value));
                      setPageContracts(1);
                    }}
                    style={{
                      padding: "2px 6px",
                      minWidth: 60,
                    }}
                  >
                    {[5, 10, 20, 50].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>


          <table className="table-clean">
            <thead>
              <tr>
                <th>Name</th>
                <th className="th-narrow col-id">ID</th>
                <th className="th-narrow col-id">Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((c) => {
                const local = runs[c.id] ?? { status: "idle", progress: 0 };
                const hasBackend = isKnownStatus(c.status);
                const backendRunning = hasBackend && isRunningStatus(c.status);
                const backendTerminal = hasBackend && isTerminalStatus(c.status);
                const backendPct = hasBackend ? statusToPct[c.status as keyof typeof statusToPct] : 0;

                const localRunning = local.status === "queued" || local.status === "running";

                const showBackendProgress = backendRunning;
                const showLocalProgress = !showBackendProgress && localRunning && !backendTerminal;

                const progress = showBackendProgress ? backendPct : showLocalProgress ? local.progress : 0;

                const progressLabel = showBackendProgress
                  ? formatStatus(c.status)
                  : showLocalProgress
                  ? c.status === "analysis_completed" || c.status === "analysis_failed"
                    ? "re-analyzing"
                    : "analyzing"
                  : formatStatus(c.status);

                const terminal = backendTerminal;

                return (
                  <tr key={c.id}>
                    <td>
                      <div className="row-title">{c.name}</div>
                      <div className="row-sub muted-alt">
                        {c.updatedAt ? `Updated ${new Date(c.updatedAt).toLocaleString()}` : "—"}
                      </div>
                    </td>
                    <td className="muted-alt col-id">{c.id}</td>
                    <td className="muted-alt col-id">
                      {showBackendProgress || showLocalProgress ? (
                        <StatusCell label={progressLabel} progress={progress} />
                      ) : terminal ? (
                        <>
                          {c.status === "analysis_completed" && <span className="stat--ok">Completed ✓</span>}
                          {c.status === "analysis_failed" && <span className="stat--bad">Failed</span>}
                        </>
                      ) : (
                        <span className="muted-alt small">
                          {isKnownStatus(c.status) ? formatStatus(c.status) : "—"}
                        </span>
                      )}
                    </td>
                    <td className="td-actions">
                      {/* {c.status === "analysis_completed" && (
                        <a className="btn small" href={`/contract/${c.id}`}>
                          View
                        </a>
                      )} */}

                      {c.status !== "analysis_completed" && c.status === "analysis_failed" && (
                        <a className="btn small" href={`/live/${c.id}`}>
                          Live
                        </a>
                      )}

                      {(() => {
                        // const local = runs[c.id] ?? { status: "idle", progress: 0 };
                        const hasBackend = isKnownStatus(c.status);
                        const backendRunning = hasBackend && isRunningStatus(c.status);
                        const backendTerminal = hasBackend && isTerminalStatus(c.status);
                        // const localRunning = local.status === "queued" || local.status === "running";
                        const busy = backendRunning;

                        if (busy) {
                          return <button className="btn small" disabled>{backendRunning ? "Analyzing…" : "Re-analyzing…"}</button>;
                        }

                        return (
                          <a className="btn small primary" href={`/live/${c.id}`} title={backendTerminal ? "Re-run analysis" : "Start analysis"}>{backendTerminal ? "Re-analyze" : "Analyze"}</a>
                          );
                      })()}
                    </td>
                  </tr>
                );
              })}
              {!loading && contracts.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    No contracts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="pager">
            <button className="btn small ghost-alt pointer" disabled={pageContracts === 1} onClick={() => gotoContracts(1)}>
              « First
            </button>
            <button
              className="btn small ghost-alt pointer"
              disabled={pageContracts === 1}
              onClick={() => gotoContracts(pageContracts - 1)}
            >
              ‹ Prev
            </button>
            <div className="pager-info small">
              Page <strong>{pageContracts}</strong> of <strong>{totalPagesContracts}</strong>
            </div>
            <button
              className="btn small ghost-alt pointer"
              disabled={pageContracts === totalPagesContracts}
              onClick={() => gotoContracts(pageContracts + 1)}
            >
              Next ›
            </button>
            <button
              className="btn small ghost-alt pointer"
              disabled={pageContracts === totalPagesContracts}
              onClick={() => gotoContracts(totalPagesContracts)}
            >
              Last »
            </button>
          </div>
        </div>

      </section>

      {/* ===== Users (ADMIN only) ===== */}
      {role === "ADMIN" && (
        <section style={{ marginTop: 16, ...twoColUsers }}>
          {/* LEFT: Users table card */}
          <div className="card flat">
            <div className="title" style={{ justifyContent: "space-between", display: "flex" }}>
              <strong>Users</strong>
              <div style={{ display: "flex", marginRight: "20px" }}>
                <button className="btn small primary pointer" onClick={() => setShowCreateUser(true)}>
                  + Create User
                </button>
              </div>
            </div>

            {/* Controls */}
            <div
              className="table-toolbar"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <div className="muted-alt small" style={{ flex: "0 0 auto" }}>
                {totalUsers} Total
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 8,
                  flex: "1 1 auto",
                  minWidth: 180,
                }}
              >
                <input
                  className="field"
                  placeholder="Search email, role, or ID…"
                  value={qUsers}
                  onChange={(e) => {
                    setQUsers(e.target.value);
                    setPageUsers(1);
                  }}
                  style={{
                    flex: "1 1 160px",
                    minWidth: 140,
                    maxWidth: 280,
                  }}
                />

                <div
                  className="table-pagesize"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <label
                    className="small muted-alt"
                    htmlFor="ps-users"
                    style={{ whiteSpace: "nowrap" }}
                  >
                    Rows
                  </label>
                  <select
                    id="ps-users"
                    value={pageSizeUsers}
                    onChange={(e) => {
                      setPageSizeUsers(Number(e.target.value));
                      setPageUsers(1);
                    }}
                    style={{
                      padding: "2px 6px",
                      minWidth: 60,
                    }}
                  >
                    {[5, 10, 20, 50].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>


            {errUsers && (
              <div className="muted small" style={{ color: "var(--bad)" }}>
                Error: {specialCharacterRemove(errUsers)}
              </div>
            )}

            <table className="table-clean">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Role</th>
                  <th className="muted-alt col-id">Status</th>
                  <th className="th-narrow col-id">Updated</th>
                </tr>
              </thead>
              <tbody>
                {loadingUsers && (
                  <tr>
                    <td colSpan={4} className="muted">
                      Loading users…
                    </td>
                  </tr>
                )}

                {!loadingUsers &&
                  pagedUsers.map((u) => (
                    <tr key={u._id}>
                      <td>
                        <div className="row-title">{u.email}</div>
                      </td>
                      <td>
                        <span className="badge text-black">{u.role}</span>
                      </td>
                      <td className="muted-alt col-id">
                        <span className={`badge text-black ${u.status ? "bg-success" : "bg-danger" } pointer`} onClick={() => { updateUser({ user_id: u._id, status: !u.status })}}>⇋ {u.status ? "Active" : "Not Active"}</span>
                      </td>
                      <td className="muted-alt small col-id">{formatDateTime(u.updatedAt)}</td>
                    </tr>
                  ))}

                {!loadingUsers && pagedUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="pager">
              <button className="btn small ghost-alt pointer" disabled={pageUsersClamped === 1} onClick={() => setPageUsers(1)}>
                « First
              </button>
              <button
                className="btn small ghost-alt pointer"
                disabled={pageUsersClamped === 1}
                onClick={() => setPageUsers(pageUsersClamped - 1)}
              >
                ‹ Prev
              </button>
              <div className="pager-info small">
                Page <strong>{pageUsersClamped}</strong> of <strong>{totalPagesUsers}</strong>
              </div>
              <button
                className="btn small ghost-alt pointer"
                disabled={pageUsersClamped === totalPagesUsers}
                onClick={() => setPageUsers(pageUsersClamped + 1)}
              >
                Next ›
              </button>
              <button
                className="btn small ghost-alt pointer"
                disabled={pageUsersClamped === totalPagesUsers}
                onClick={() => setPageUsers(totalPagesUsers)}
              >
                Last »
              </button>
            </div>
          </div>

          {/* RIGHT: Create user panel */}
          {/* RIGHT: Create user panel (only when open) */}
          {showCreateUser && (
            <CreateUserPanel
              onClose={(created?: boolean) => {
                setShowCreateUser(false);
                if (created) fetchUsers();
              }}
            />
          )}
        </section>
      )}

      {/* Charts */}
      <div className="grid grid-3" style={{ marginTop: 16 }}>
        <PortfolioIRRLine points={irrSeries} />
        <RiskBreakdownBar
          items={MOCK_PORTFOLIO.riskByVertical.map(({ label, value }) => ({
            label,
            pct: value,
          }))}
        />
        <RecoveryDoughnut valueEUR={MOCK_PORTFOLIO.potentialRecoveriesEUR} />
      </div>
    </main>
  );
}
