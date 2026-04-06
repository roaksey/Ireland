import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { login, setToken } from "../api/auth"
import { useSEO } from "../utils/seo"

export default function Login() {
  const nav = useNavigate()
  const [email, setEmail] = useState("")
  const [pw, setPw] = useState("")
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useSEO({
    title: "Login",
    description:
      "Access your SAI-CRS account to manage contract analyses, view reports, and monitor AI-powered insights securely.",
    siteName: "SAI-CRS",
  });

  function validate(): boolean {
    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address.")
      return false
    }
    if (!pw || pw.length < 1) {
      // spec does not require length, just present
      setError("Please enter your password.")
      return false
    }
    return true
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // console.log("login");
    setError(null)
    // console.log("login");
    if (!validate()) return
    // console.log("login");
    setBusy(true)
    // console.log("login");
    try {
      // console.log("login");
      const { token, role } = await login({ email, password: pw })
      // console.log("login", token, role);
      setToken(token, remember)
      // (optional) you can persist role if you need client-side gating:
      localStorage.setItem("role", role) // or sessionStorage if not remembered
      nav("/dashboard")
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Please check your email and password and try again."
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  function forgotPassword(e: React.MouseEvent) {
    e.preventDefault()
    alert("Forgot password flow goes here.")
  }

  // function loginWithGoogle() { alert("Google OAuth goes here.") }
  // function loginWithMicrosoft() { alert("Microsoft OAuth goes here.") }

  return (
    <main
      className="container section"
      style={{ display: "grid", placeItems: "center", minHeight: "60vh" }}
    >
      <form
        onSubmit={onSubmit}
        className="card form padding-10"
        // style={{ width: "min(520px, 100%)", padding: 22 }}
        noValidate
      >
        <h2 style={{ margin: "0 0 6px" }}>Welcome back</h2>
        <p className="muted-alt small">Sign in to continue to your workspace.</p>

        {error && (
          <p
            className="error"
            role="alert"
            style={{
              background: "rgba(255,0,0,.08)",
              border: "1px solid rgba(255,0,0,.25)",
              color: "#ffb3b3",
              padding: "8px 10px",
              borderRadius: 10,
              margin: "8px 0",
              fontSize: "0.85rem",
            }}
          >
            {error}
          </p>
        )}

        <div className="input">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            className="field"
            type="email"
            required
            placeholder="you@firm.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="input" style={{ position: "relative" }}>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            className="field"
            type={show ? "text" : "password"}
            required
            placeholder="••••••••"
            autoComplete="current-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <button
            type="button"
            aria-label={show ? "Hide password" : "Show password"}
            onClick={() => setShow((s) => !s)}
            className="btn ghost"
            style={{
              position: "absolute",
              right: 8,
              bottom: 8,
              padding: "6px 10px",
              fontSize: "0.8rem",
            }}
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>

        <div
          className="auth-meta"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
          }}
        >
          <label className="small" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              style={{ accentColor: "#10a37f" }}
            />
            Remember me
          </label>
          <a href="#" className="small muted" onClick={forgotPassword}>
            Forgot password?
          </a>
        </div>

        <button
          className="btn primary"
          style={{ width: "100%", marginTop: 8 }}
          type="submit"
          disabled={busy}
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "center",
            gap: 10,
            margin: "10px 0",
          }}
        >
          {/* <hr />
          <span className="muted text-xs">or</span>
          <hr /> */}
        </div>
{/* 
        <div className="oauth" style={{ display: "grid", gap: 8 }}>
          <button type="button" className="btn" onClick={loginWithGoogle}>
            Continue with Google
          </button>
          <button type="button" className="btn" onClick={loginWithMicrosoft}>
            Continue with Microsoft
          </button>
        </div>

        <p className="muted small" style={{ marginTop: 10 }}>
          By continuing you agree to our Terms and Privacy Policy.
        </p> */}
      </form>
    </main>
  )
}
