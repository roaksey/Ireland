import React, { useEffect, useRef, useState } from "react";
import { ENV } from "../env";
import { authHeaders, logOutToken } from "../utils/func.inc";

type IdStatus = "idle" | "checking" | "available" | "exists" | "forbidden" | "error";
type UploadStatus =
  | "idle"
  | "getting_token"
  | "encrypting"
  | "error_encrypting"
  | "uploading"
  | "done"
  | "error";

export default function CreateContractCard({ onClose }: { onClose: () => void }) {
  const [contractId, setContractId] = useState("");
  const [name, setName] = useState("");
  const [sector, setSector] = useState("general");
  const [analysisMode, setAnalysisMode] = useState("standard");

  // PASSWORD DISABLED (commented but kept)
  // const [password, setPassword] = useState("");

  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const [s3Key, setS3Key] = useState<string | null>(null);

  // NEW: ID availability states
  const [idStatus, setIdStatus] = useState<IdStatus>("idle");
  const [idMsg, setIdMsg] = useState<string>(""); // inline helper text
  const checkAbortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<number | null>(null);

  // ✅ Password dependency removed
  const canPickFile = idStatus === "available" && Boolean(name.trim());

  // Reset upload UI when ID/Name changes
  useEffect(() => {
    setMsg(null);
    setUploadStatus("idle");
    setUploadProgress(0);
    setS3Key(null);
  }, [contractId, name]);

  const ALLOWED = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ] as const;

  const EXT_MAP: Record<string, string> = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };

  function inferExtAndMime(f: File) {
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    let mime = f.type;
    if (!ALLOWED.includes(mime as any)) {
      if (EXT_MAP[ext]) mime = EXT_MAP[ext];
    }
    return { ext, mime };
  }

  // --- ID availability check (debounced + abortable) ---
  useEffect(() => {
    // Clear previous state if empty
    if (!contractId.trim()) {
      setIdStatus("idle");
      setIdMsg("");
      checkAbortRef.current?.abort();
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      return;
    }

    if (contractId.trim().length < 3) {
      setIdStatus("error");
      setIdMsg("ID too short");
      return;
    }

    if (contractId.trim().length > 50) {
      setIdStatus("error");
      setIdMsg("ID too long");
      return;
    }

    if (!/^[A-Za-z0-9_-]+$/.test(contractId.trim())) {
      setIdStatus("error");
      setIdMsg("Only letters, numbers, hyphens (-), and underscores (_) are allowed");
      return;
    }

    setIdStatus("checking");
    setIdMsg("Checking availability…");

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      // Abort previous request
      checkAbortRef.current?.abort();
      const ctrl = new AbortController();
      checkAbortRef.current = ctrl;

      try {
        const url = new URL(`${ENV.API_BASE}/api/v2/contracts/check-id`);
        url.searchParams.set("contract_id", contractId.trim());

        const res = await fetch(url.toString(), {
          method: "GET",
          headers: authHeaders(),
          credentials: "include",
          signal: ctrl.signal,
        });

        if (res.ok) {
          const j = await res.json();
          if (j?.available) {
            setIdStatus("available");
            setIdMsg("ID available ✔");
          } else {
            setIdStatus("error");
            setIdMsg("Unexpected response");
          }
          return;
        }

        const j = await res.json().catch(() => ({}));
        if (res.status === 409 || j?.error === "external_id_exists") {
          setIdStatus("exists");
          setIdMsg("Contract ID already exists.");
          return;
        }
        if (res.status === 403 || j?.error === "not_authorized") {
          logOutToken();
          setIdStatus("forbidden");
          setIdMsg("You are not authorized to use this ID.");
          return;
        }

        setIdStatus("error");
        setIdMsg(j?.error || "Error checking ID");
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        setIdStatus("error");
        setIdMsg("Network error while checking ID");
      }
    }, 400);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractId]);

  async function requestToken({ mime, ext, size }: { mime: string; ext: string; size: number }) {
    if (!canPickFile) {
      throw new Error(
        idStatus === "exists"
          ? "Contract ID already exists."
          : idStatus === "forbidden"
          ? "You are not authorized to use this ID."
          : "Enter a Name and a valid, available Contract ID."
      );
    }

    setUploadStatus("getting_token");
    const headers = authHeaders();
    const res = await fetch(`${ENV.API_BASE}/api/v2/upload/s3-token`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        contract_id: contractId,
        name,
        mime,
        ext,
        size,
        // PASSWORD DISABLED
        // encrypted: true,
      }),
      credentials: "include",
    });

    if (!res.ok) {
      logOutToken();
      const j = await res.json().catch(() => ({}));
      throw new Error(j?.error || "Failed to get upload token");
    }

    setMsg(null);
    return res.json() as Promise<{ url: string; bucket: string; key: string; expiresIn: number }>;
  }

  // ✅ Accept Blob or File
  function uploadToS3(url: string, data: Blob, mime: string): Promise<void> {
    setUploadStatus("uploading");
    setUploadProgress(0);
    setMsg(null);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", url);
      xhr.setRequestHeader("Content-Type", mime);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(pct);
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error(`S3 upload failed (${xhr.status})`));
      };
      xhr.onerror = () => reject(new Error("Network error during S3 upload"));
      xhr.send(data);
    });
  }

  async function completeUpload(args: {
    contract_id: string;
    bucket: string;
    key: string;
    filename: string;
    mime: string;
    size: number;
    name: string;
  }) {
    const headers = authHeaders();
    const res = await fetch(`${ENV.API_BASE}/api/v2/upload/complete`, {
      method: "POST",
      headers,
      body: JSON.stringify(args),
      credentials: "include",
    });

    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      logOutToken();
      throw new Error(j?.error || "Failed to finalize upload");
    }

    setUploadStatus("done");
    setMsg("Contract uploaded ✔");
    return res.json() as Promise<{
      status: "uploaded";
      contract_id: string;
      file: { filename: string; mimetype: string; size: number; path: string };
    }>;
  }

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setMsg(null);
    setUploadProgress(0);
    setUploadStatus("idle");
    setS3Key(null);

    if (!canPickFile) {
      setUploadStatus("error");
      setMsg(
        idStatus === "exists"
          ? "Contract ID already exists."
          : idStatus === "forbidden"
          ? "You are not authorized to use this ID."
          : "Enter a Name and a valid, available Contract ID first."
      );
      e.currentTarget.value = "";
      return;
    }

    const f = e.target.files?.[0] || null;
    if (!f) return;

    const { ext, mime } = inferExtAndMime(f);
    const extOk = ["pdf", "doc", "docx"].includes(ext);
    const mimeOk = ALLOWED.includes(mime as any);

    if (!extOk || !mimeOk) {
      setMsg("Please choose a PDF, DOC or DOCX file.");
      e.currentTarget.value = "";
      return;
    }

    try {
      // PASSWORD/ENCRYPTION DISABLED
      // setUploadStatus("encrypting");
      // const encrypted = await encryptFileWithPassword(f, password);
      // const encryptedBlob = new Blob([encrypted], { type: "application/octet-stream" });
      // const uploadBlob = encryptedBlob;
      // const uploadMime = "application/octet-stream";
      // const uploadSize = encryptedBlob.size;

      const uploadBlob = f; // ✅ upload original file
      const uploadMime = mime;
      const uploadSize = f.size;

      const t = await requestToken({ mime: uploadMime, ext, size: uploadSize });
      await uploadToS3(t.url, uploadBlob, uploadMime);

      const completeRes = await completeUpload({
        contract_id: contractId,
        bucket: t.bucket,
        key: t.key,
        filename: f.name,
        mime: uploadMime,
        size: uploadSize,
        name,
      });

      setS3Key(t.key);
      setUploadStatus("done");
      setMsg(`Contract uploaded ✔ — status: ${completeRes.status}`);
    } catch (err: any) {
      setUploadStatus("error");
      setMsg(err?.message || "Upload failed");
    }
  }

  function onFinish(e: React.FormEvent) {
    e.preventDefault();
    if (uploadStatus !== "done" || !s3Key) {
      setMsg("Please upload a file first.");
      return;
    }
    setMsg("Contract created ✔");
    setTimeout(onClose, 600);
  }

  // KEEP (for future), but not used right now
  /*
  async function encryptFileWithPassword(file: File, password: string): Promise<Uint8Array> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    try {
      const enc = new TextEncoder();
      const baseKey = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
      const iterations = 210_000;
      const key = await crypto.subtle.deriveKey(
        { name: "PBKDF2", hash: "SHA-256", salt, iterations },
        baseKey,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt"]
      );

      const plaintext = new Uint8Array(await file.arrayBuffer());
      const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext));

      const headerObj = {
        v: 1,
        alg: "AES-256-GCM",
        kdf: "pbkdf2",
        iter: iterations,
        salt: btoa(String.fromCharCode(...salt)),
        iv: btoa(String.fromCharCode(...iv)),
        orig_name: file.name,
        orig_mime: file.type || "application/octet-stream",
      };

      const headerBytes = enc.encode(JSON.stringify(headerObj));
      const out = new Uint8Array(6 + 2 + headerBytes.length + ciphertext.length);
      out.set([0x43, 0x53, 0x45, 0x4e, 0x43, 0x31], 0); // "CSENC1"
      out[6] = (headerBytes.length >> 8) & 0xff;
      out[7] = headerBytes.length & 0xff;
      out.set(headerBytes, 8);
      out.set(ciphertext, 8 + headerBytes.length);
      return out;
    } catch (err: any) {
      setUploadStatus("error_encrypting");
      throw new Error("Encryption failed");
    }
  }
  */

  return (
    <div className="card flat create-card padding-10">
      <div className="title" style={{ justifyContent: "space-between", display: "flex" }}>
        <strong>Create contract</strong>
        <button className="btn small ghost-alt pointer" onClick={onClose} title="Close">
          ✕
        </button>
      </div>

      <form className="form" onSubmit={onFinish}>
        <label>
          <div className="small muted-alt">Contract ID *</div>
          <input
            className="field"
            placeholder="e.g. C-2025-001"
            value={contractId}
            onChange={(e) => setContractId(e.target.value)}
            required
          />
          {contractId ? (
            <div
              className="small"
              style={{
                marginTop: 4,
                color:
                  idStatus === "available"
                    ? "var(--accent)"
                    : idStatus === "checking" || idStatus === "idle"
                    ? "var(--muted)"
                    : "var(--danger)",
              }}
            >
              {idMsg}
            </div>
          ) : null}
        </label>

        <label>
          <div className="small muted-alt">Name *</div>
          <input
            className="field"
            placeholder="e.g. LPA — Growth Fund I"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>

        <label>
          <div className="small muted-alt">Sector</div>
          <select className="field" value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="general">General</option>
            <option value="financial_services">Financial services</option>
            <option value="municipal">Municipal</option>
            <option value="insurance">Insurance</option>
          </select>
        </label>

        <label>
          <div className="small muted-alt">Analysis mode</div>
          <select className="field" value={analysisMode} onChange={(e) => setAnalysisMode(e.target.value)}>
            <option value="fast">Fast</option>
            <option value="standard">Standard</option>
            <option value="comprehensive">Comprehensive</option>
            <option value="gallagher_pilot">Gallagher Pilot</option>
          </select>
        </label>

        {/* PASSWORD UI DISABLED (commented)
        <label>
          <div className="small muted-alt">Contract password *</div>
          <input
            className="field"
            type="password"
            placeholder="Enter at least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {password && password.length < 6 && (
            <div className="small" style={{ marginTop: 4, color: "var(--danger)" }}>
              Password too short (min 6 chars)
            </div>
          )}
        </label>
        */}

        <label>
          <div className="small muted-alt">File (PDF, DOC, DOCX) *</div>
          <input
            className="field"
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={onFileChange}
            required
            disabled={!canPickFile || uploadStatus === "getting_token" || uploadStatus === "uploading"}
            title={!canPickFile ? "Enter a Name and a valid, available Contract ID first." : undefined}
          />
        </label>

        {uploadStatus !== "idle" && (
          <div style={{ marginTop: 6 }}>
            <div className="muted-alt small" style={{ marginBottom: 6 }}>
              {uploadStatus === "uploading" && `Uploading… ${uploadProgress}%`}
              {uploadStatus === "encrypting" && "Encrypting file…"}
              {uploadStatus === "getting_token" && "Requesting upload token…"}
              {uploadStatus === "done" && "Uploaded ✔"}
              {uploadStatus === "error" && "Upload failed"}
              {uploadStatus === "error_encrypting" && "Encrypting file failed"}
            </div>
            {uploadStatus === "uploading" && (
              <div className="progress-flat">
                <div className="progress-flat__bar" style={{ width: `${uploadProgress}%` }} />
              </div>
            )}
          </div>
        )}

        {msg && (
          <div className="small" style={{ marginTop: 8, color: msg.includes("✔") ? "var(--accent)" : "var(--danger)" }}>
            {msg}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button className="btn primary pointer" type="submit" disabled={uploadStatus !== "done"}>
            Create
          </button>
          <button type="button" className="btn ghost-alt pointer" onClick={onClose}>
            Cancel
          </button>
        </div>

        <div className="small muted-alt" style={{ marginTop: 8, fontWeight: "bold" }}>
          Flow: Upload the contract and analyze.
        </div>
      </form>
    </div>
  );
}
