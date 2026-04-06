import { useSEO } from "../utils/seo";
export default function Privacy() {
  useSEO({
    title: "Privacy Policy",
    description:
      "Learn how SAI-CRS collects, uses, and protects your data in compliance with GDPR and best security practices.",
    siteName: "SAI-CRS",
  });
  return (
    <main className="container section">
      <header className="hero">
        <span className="badge">Legal</span>
        <h1 className="text-h1">Privacy Policy</h1>
        <p className="muted small">
          Your privacy is important to us. This policy explains how SAI-CRS handles your data responsibly.
        </p>
      </header>

      <section className="grid card padding-10">
        <h2 className="text-h3">1. Data We Collect</h2>
        <p className="small muted-alt">
          We collect information you provide directly (such as name, email, and organization) and analytics data to
          improve system performance.
        </p>

        <h2 className="text-h3">2. How We Use Data</h2>
        <p className="small muted-alt">
          Data is used for service delivery, performance monitoring, fraud prevention, and communication purposes only.
        </p>

        <h2 className="text-h3">3. Sharing of Information</h2>
        <p className="small muted-alt">
          We do not sell, rent, or trade your personal data. Limited sharing may occur with trusted partners for
          technical maintenance or analytics under strict confidentiality.
        </p>

        <h2 className="text-h3">4. Data Retention & Access</h2>
        <p className="small muted-alt">
          Your data is retained as long as your account remains active. You may request deletion or export of your data
          by contacting support@cri1v.com.
        </p>

        <h2 className="text-h3">5. Cookies</h2>
        <p className="small muted-alt">
          We use minimal cookies for authentication and analytics. You can disable them in browser settings, but some
          features may not function properly.
        </p>
      </section>
    </main>
  );
}