import React from "react";

type UnLockedProps = {
  unlockContract?: (password: string) => Promise<void> | void;
  placeholder?: string;
  buttonLabel?: string;
  errMsg?: string | null;
};

/**
 * 🔒 PASSWORD / UNLOCK UI DISABLED
 *
 * This component is intentionally short-circuited so that:
 * - No password UI is rendered
 * - No blocking occurs
 * - Existing imports do not break
 *
 * To re-enable password protection in the future:
 * 1. Remove the early `return null`
 * 2. Restore the original UI below
 */
const UnLocked: React.FC<UnLockedProps> = () => {
  return null;

  /*
  ============================
  ORIGINAL IMPLEMENTATION
  (kept for future re-enable)
  ============================

  const [value, setValue] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setValue(e.target.value);
    if (error) setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError("Password is required");
      return;
    }
    setLoading(true);
    try {
      await unlockContract?.(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to unlock");
    } finally {
      setValue("");
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        flexGrow: 1,
        width: "100%",
        display: "grid",
        placeItems: "center",
        padding: "16px",
        boxSizing: "border-box",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "auto",
          maxWidth: 420,
          background: "var(--clearbg, #fff)",
          border: "1px solid rgba(0,0,0,0.08)",
          borderRadius: 12,
          boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
          padding: 24,
        }}
      >
        <div style={{ fontSize: "1rem", fontWeight: 600, marginBottom: 14, textAlign: "center" }}>
          Unlock Contract
        </div>

        <label htmlFor="unlock-password">Password</label>

        <input
          id="unlock-password"
          type={show ? "text" : "password"}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          autoFocus
        />

        <button type="submit" disabled={loading || !value.trim()}>
          {loading ? "Unlocking..." : buttonLabel}
        </button>
      </form>
    </div>
  );
  */
};

export default UnLocked;
