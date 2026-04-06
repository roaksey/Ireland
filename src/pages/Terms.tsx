import { useSEO } from "../utils/seo";
export default function Terms() {
  useSEO({
    title: "Terms & Conditions",
    description:
      "Read the Terms & Conditions for SAI-CRS covering account use, licensing, acceptable use, limitations, and legal terms.",
    siteName: "SAI-CRS",
  });
  return (
    <main className="container section">
      <header className="hero">
        <span className="badge">Legal</span>
        <h1 className="text-h1">Terms & Conditions</h1>
        <p className="muted small">
          Please review the following terms carefully before using SAI-CRS.
        </p>
      </header>

      <section className="grid card padding-10">
        <h2 className="text-h3">1. Acceptance of Terms</h2>
        <p className="small muted-alt">
          By accessing or using the SAI-CRS platform, you agree to be bound by these Terms & Conditions and all
          applicable laws and regulations.
        </p>

        <h2 className="text-h3">2. Use of Platform</h2>
        <p className="small muted-alt">
          You may use this platform only for lawful purposes. You agree not to misuse data, reverse-engineer the system,
          or engage in activities that may compromise platform integrity.
        </p>

        <h2 className="text-h3">3. Intellectual Property</h2>
        <p className="small muted-alt">
          All content, algorithms, and analytics generated within SAI-CRS are the intellectual property of
          CRI Systems and may not be copied or redistributed without consent.
        </p>

        <h2 className="text-h3">4. Limitation of Liability</h2>
        <p className="small muted-alt">
          CRI Systems shall not be liable for any indirect, incidental, or consequential damages arising from use or
          inability to use the platform.
        </p>

        <h2 className="text-h3">5. Changes to Terms</h2>
        <p className="small muted-alt">
          We may revise these Terms from time to time. Continued use of the platform constitutes acceptance of the
          updated Terms.
        </p>
      </section>
    </main>
  );
}
