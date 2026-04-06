import { useEffect, useRef, useState } from "react";
import { ENV } from "../env";
import { useParams } from "react-router-dom";
import {
  authHeaders,
  logOutToken,
  specialCharacterRemove,
  formatJsonReadable,
} from "../utils/func.inc";
import { AnalyzingBanner } from "../components/AnalyzingBanner";
import ResponsiveSidebar from "./ResponsiveSidebar";
import RawAnalysisCards from "./RawAnalysisCards";
// import UnLocked from "../components/UnLocked"; // 🔒 password UI disabled (kept for future)
import { useSEO } from "../utils/seo";

type Status =
  | "idle"
  | "connecting"
  | "open"
  | "closed"
  | "error"
  | "upload"
  | "detection"
  | "decision"
  | "monitoring";

/* =========================
   SSE PARSER (event + data)
   ========================= */
type SseHandler = (evt: {
  event: string; // "status" | "json" | "chunk" | "error" | ...
  data: string;
}) => void;

function createSseParser(onEvent: SseHandler) {
  let buffer = "";
  let currentEvent = "message";
  let currentData: string[] = [];

  const flush = () => {
    if (currentData.length === 0) return;
    const data = currentData.join("\n");
    onEvent({ event: currentEvent, data });
    currentEvent = "message";
    currentData = [];
  };

  return (chunk: string) => {
    buffer += chunk.replace(/\r\n/g, "\n");

    // Process complete lines, keep remainder
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (line === "") {
        // End of one SSE event block
        flush();
        continue;
      }

      if (line.startsWith(":")) continue; // comment

      if (line.startsWith("event:")) {
        currentEvent = line.slice(6).trim() || "message";
        continue;
      }

      if (line.startsWith("data:")) {
        currentData.push(line.slice(5).replace(/^ /, ""));
        continue;
      }

      // ignore id:, retry:, etc.
    }
  };
}

/* =========================
   PAGE
   ========================= */
export default function LiveAnalyze() {
  const { externalId = "unknown" } = useParams();

  const [status, setStatus] = useState<Status>("idle");
  const [streamStatus, setStreamStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState<number>(0);

  const [streamText, setStreamText] = useState<string>("");
  const [machineJson, setMachineJson] = useState<any>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const startedOnceRef = useRef<boolean>(false);
  const inflightRef = useRef<boolean>(false);

  // 🔓 Password/unlock disabled (always unlocked)
  const [unlocked] = useState<boolean>(true);

  const fmtNow = () => new Date().toLocaleString(undefined, { hour12: false });

  useSEO({
    title: `Analyzing Contract ${externalId ? `– ${externalId}` : ""}`,
    description:
      "SAI-CRS is analyzing this contract in real time — extracting facility value, maturity date, sacred rights clauses, and benchmark context for complete risk intelligence.",
    siteName: "SAI-CRS",
  });

  const tryParse = (s: string) => {
    try {
      return JSON.parse(s);
    } catch {
      return null;
    }
  };

  async function start(opts?: { force?: boolean }) {
    // ✅ prevent accidental re-entry that causes abort/cancel
    if (inflightRef.current && !opts?.force) return;
    inflightRef.current = true;

    // ✅ only abort if we are intentionally restarting
    if (opts?.force && abortRef.current) {
      try {
        abortRef.current.abort();
      } catch {}
      abortRef.current = null;
    }

    setStatus("connecting");
    setStreamStatus("connecting");
    setProgress(0);

    setStreamText("");
    setMachineJson(null);
    setErrMsg(null);

    const base = authHeaders?.() || {};
    const headers: Record<string, string> = {
      Accept: "text/event-stream",
      ...(base.Authorization ? { Authorization: base.Authorization } : {}),
    };

    const url = `${ENV.API_BASE}/api/v2/analyze/contract/stream/${externalId}`;
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    let resp: Response;
    try {
      resp = await fetch(url, {
        method: "GET",
        headers,
        credentials: "include",
        signal: ctrl.signal,
      });
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : String(e);

      // ✅ Abort is not an “error” – don’t show cancel
      if (e instanceof DOMException && e.name === "AbortError") {
        inflightRef.current = false;
        return;
      }

      setErrMsg(msg || "Network error");
      setStatus("error");
      setStreamStatus("error");
      abortRef.current = null;
      inflightRef.current = false;
      return;
    }

    if (resp.status === 401) {
      logOutToken();
      setErrMsg("Unauthorized");
      setStatus("error");
      setStreamStatus("error");
      abortRef.current = null;
      inflightRef.current = false;
      return;
    }

    if (!resp.ok || !resp.body) {
      let msg = `HTTP ${resp.status} ${resp.statusText}`;
      try {
        const errJson = await resp.json();
        if (errJson?.error) msg = errJson.error;
      } catch {
        /* ignore */
      }
      setErrMsg(msg);
      setStatus("error");
      setStreamStatus("error");
      abortRef.current = null;
      inflightRef.current = false;
      return;
    }

    setStatus("open");
    setStreamStatus("open");

    const reader = resp.body.getReader();
    const decoder = new TextDecoder("utf-8");

    const feed = createSseParser(({ event, data }) => {
      const raw = (data ?? "").trim();
      const payload = raw ? tryParse(raw) : null;

      // Your backend sometimes sends payload.type even when event is "message"
      const kind = payload?.type || event;

      switch (kind) {
        case "status": {
          if (payload && typeof payload === "object") {
            if (payload.phase) setStreamStatus(payload.phase as Status);
            if (typeof payload.progress === "number") setProgress(payload.progress);

            if (payload.execution === "failed") {
              setErrMsg(payload?.message || "Stream failed");
              setStatus("error");
              setStreamStatus("error");
            } else if (payload.execution === "completed") {
              setStatus("closed");
              setStreamStatus("closed");
            }
          }
          return;
        }

        case "json": {
          // ✅ IMPORTANT FIX:
          // backend sends { type:"json", data:{...analysis...} }
          // store payload.data not wrapper
          const analysis = payload?.data ?? payload ?? raw;
          setMachineJson(analysis);

          setStatus("closed");
          setStreamStatus("closed");
          return;
        }

        case "chunk": {
          const text = payload?.data ?? raw;
          if (text) setStreamText((prev) => prev + String(text));
          return;
        }

        case "error": {
          const msg = payload?.message ?? raw ?? "Stream failed";
          setErrMsg(msg);
          setStatus("error");
          setStreamStatus("error");
          return;
        }

        case "done": {
          setStatus("closed");
          setStreamStatus("closed");
          return;
        }

        default: {
          // fallback
          if (!raw) return;
          if (raw === "[DONE]" || raw.endsWith("[DONE]")) {
            setStatus("closed");
            setStreamStatus("closed");
            return;
          }
          setStreamText((prev) => prev + raw);
          return;
        }
      }
    });

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        feed(decoder.decode(value, { stream: true }));
      }
    } catch (e: any) {
      // ✅ Abort is not a UI error
      if (e instanceof DOMException && e.name === "AbortError") {
        return;
      }

      const msg = e instanceof Error ? e.message : String(e);
      setErrMsg(msg || "Stream failed");
      setStatus("error");
      setStreamStatus("error");
    } finally {
      abortRef.current = null;
      inflightRef.current = false;

      setStatus((s) => (s === "open" || s === "connecting" ? "closed" : s));
      setStreamStatus((s) => (s === "open" || s === "connecting" ? "closed" : s));
    }
  }

  // ✅ Start only once per externalId, avoid double-start causing abort
  useEffect(() => {
    if (!externalId) return;

    // cancel prior stream when externalId changes
    if (startedOnceRef.current) {
      start({ force: true });
    } else {
      startedOnceRef.current = true;
      start({ force: true });
    }

    return () => {
      // abort on unmount
      try {
        abortRef.current?.abort();
      } catch {}
      abortRef.current = null;
      inflightRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalId]);

  const busy = (status === "connecting" || status === "open") && !machineJson;
  const hasCards = /(^|\n)##\s+/.test(streamText);

  return (
    <div className={streamText || machineJson ? "app" : "app-no-data"}>
      {/* Sidebar */}
      {(streamText || machineJson) && (
        <ResponsiveSidebar
          status={status}
          externalId={externalId}
          errMsg={errMsg}
          busy={busy}
          // ✅ Force restart only when user clicks start
          start={() => start({ force: true })}
        />
      )}

      {/* Content */}
      <div className="content">
        {machineJson ? (
          <div className="whitebg full-bleed">
            <main className="container section">
              {status === "open" && unlocked && (
                <AnalyzingBanner streamStatus={streamStatus} progress={progress} />
              )}

              <div className="card" style={{ overflow: "auto" }}>
                <h2 className="m0">PreprocessedContract (raw)</h2>
                <p className="muted-alt">
                  Format is generated in the client from the backend JSON payload.
                </p>

                {/* ✅ FIX: don't put <div> inside <pre> */}
                <div
                  style={{
                    margin: 0,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    fontFamily:
                      "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                    fontSize: 13,
                    lineHeight: 1.6,
                  }}
                >
                  {typeof machineJson === "string" ? (
                    <pre style={{ margin: 0 }}>{machineJson}</pre>
                  ) : (
                    <div
                      className="formatted-json"
                      dangerouslySetInnerHTML={{
                        __html: formatJsonReadable(machineJson),
                      }}
                    />
                  )}
                </div>
              </div>
            </main>
          </div>
        ) : hasCards ? (
          <RawAnalysisCards
            raw={streamText}
            updatedAt={fmtNow()}
            streamStatus={streamStatus}
            busy={busy}
            status={status}
          />
        ) : (
          <div className="whitebg full-bleed">
            <main className="container section whitespace-pre-wrap">
              {status === "open" && unlocked && (
                <AnalyzingBanner streamStatus={streamStatus} progress={progress} />
              )}

              {status !== "open" && unlocked && (
                <p className={`muted-alt ${status === "error" ? "error-text" : ""} card bold`}>
                  {status === "error" ? `${specialCharacterRemove(status)}: ` : ""}
                  {errMsg ? specialCharacterRemove(errMsg) : ""}
                </p>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
