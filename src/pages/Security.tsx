import { useSEO } from "../utils/seo";
export default function Security() {
  useSEO({
    title: "Security",
    description:
      "Explore how SAI-CRS secures your contract data with encryption, audit logging, and enterprise-grade compliance.",
    siteName: "SAI-CRS",
  });
  return (
    <main className="container section">
      <header className="hero">
        <span className="badge">Trust</span>
        <h1 className="text-h1">Security & Compliance</h1>
        <p className="muted small">
          SAI-CRS is designed with enterprise-grade security and regulatory compliance in mind.
        </p>
      </header>

      <section className="grid card padding-10">
        <h2 className="text-h3">1. Data Encryption</h2>
        <p className="small muted-alt">
          All data is encrypted in transit (TLS 1.3) and at rest (AES-256). Sensitive credentials are never stored in
          plain text.
        </p>

        <h2 className="text-h3">2. Authentication & Access Control</h2>
        <p className="small muted-alt">
          Access is governed by role-based permissions, enforced with multi-factor authentication and session timeout
          policies.
        </p>

        <h2 className="text-h3">3. Infrastructure Security</h2>
        <p className="small muted-alt">
          The platform is hosted in secure data centers that comply with ISO 27001, SOC 2, and GDPR standards.
        </p>

        <h2 className="text-h3">4. Monitoring & Incident Response</h2>
        <p className="small muted-alt">
          Continuous monitoring detects anomalies in real time. Any potential breach triggers an immediate incident
          response and client notification process.
        </p>

        <h2 className="text-h3">5. Responsible Disclosure</h2>
        <p className="small muted-alt">
          If you discover a vulnerability, please report it responsibly to{" "}
          <a href="mailto:security@cri1v.com">security@cri1v.com</a>. Verified reports may be eligible for recognition.
        </p>
      </section>
    </main>
  );
}