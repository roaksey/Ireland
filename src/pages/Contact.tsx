import { useState } from "react"
import { useSEO } from "../utils/seo";
export default function Contact() {
  const [sent, setSent] = useState(false)

  useSEO({
    title: "Contact",
    description:
      "Get in touch with the SAI-CRS team for product demos, partnerships, or support inquiries. We help institutions strengthen due diligence with AI-powered contract intelligence.",
    siteName: "SAI-CRS",
  });

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // TODO: replace with real API call
    setSent(true)
  }

  return (
    <main className="container section padding-10">
      <header className="hero">
        <span className="badge">Get in touch</span>
        <h1 className="text-h1">Contact SAI-CRS</h1>
        <p className="muted small">
          We’re here to answer questions about capital recovery, risk monitoring, and platform access.
        </p>
      </header>

      <div className="grid grid-2">
        {/* Contact Form */}
        <form className="card padding-10 form" onSubmit={onSubmit}>
          {sent ? (
            <p className="small">✅ Message sent! (wire to backend)</p>
          ) : (
            <>
              <div className="input">
                <label htmlFor="name">Name</label>
                <input id="name" className="field" placeholder="Jane Doe" required />
              </div>
              <div className="input">
                <label htmlFor="email">Email</label>
                <input id="email" className="field" type="email" placeholder="jane@firm.com" required />
              </div>
              <div className="input">
                <label htmlFor="msg">Message</label>
                <textarea id="msg" className="field" rows={6} placeholder="How can we help?" required />
              </div>
              <button className="btn primary">Send</button>
            </>
          )}
        </form>

        {/* Contact Info */}
        <div className="card padding-10 contact-info">
          <div className="title text-h3">Offices</div>
          <p className="muted-alt small">📍 Denver • London • Remote</p>
          <hr />
          <div className="title text-h3">Support</div>
          <p className="muted-alt small">✉️ support@CRI1v.com</p>
          <p className="muted-alt small">📞 +353 1 234 5678</p>
          <hr />
          <div className="title text-h3">Follow us</div>
          <p className="muted-alt small">
            🔗 <a href="#">LinkedIn</a> · <a href="#">Twitter</a>
          </p>
        </div>
      </div>
    </main>
  )
}
