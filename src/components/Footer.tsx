import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="container-footer footer">
      <div className="grid grid-2 narrow-down">
        {/* Left Section */}
        <div>© 2025 SAI-CRS Ltd.</div>

        {/* Right Section — with accessible inline nav links */}
        <div style={{ textAlign: "right" }}>
          <Link to="/terms" className="muted small footer-link">
            Terms
          </Link>{" "}
          ·{" "}
          <Link to="/privacy" className="muted small footer-link">
            Privacy
          </Link>{" "}
          ·{" "}
          <Link to="/security" className="muted small footer-link">
            Security
          </Link>
        </div>
      </div>
    </footer>
  );
}
