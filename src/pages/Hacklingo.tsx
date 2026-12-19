import { Link } from "react-router-dom";
import SEOHead from "@/components/SEOHead";

const Hacklingo = () => (
  <>
    <SEOHead path="/hacklingo" description="ჰაკლინგო — ისწავლე კიბერუსაფრთხოება ქართულად, თეორიით, გამოძიებებითა და იზოლირებული სასწავლო ლაბებით." />
    <div style={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column", background: "#09070f" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 14px", borderBottom: "1px solid rgba(155,110,255,.18)" }}>
        <Link to="/" className="btn btn-ghost" style={{ padding: "6px 12px" }}>
          <span className="material-symbols-rounded">arrow_back</span> CodeZero
        </Link>
        <strong style={{ color: "var(--gold)" }}>ჰაკლინგო</strong>
      </div>
      <iframe title="ჰაკლინგო" src="/hacklingo-app.html" style={{ flex: 1, minHeight: 0, width: "100%", border: 0 }} />
    </div>
  </>
);
export default Hacklingo;