import { useEffect, useMemo } from "react";
import { Spinner } from "react-bootstrap";
import { Navigate, useSearchParams } from "react-router-dom";
import { verifyEmailRequest } from "../services/authApi";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = useMemo(() => (searchParams.get("token") || "").trim(), [searchParams]);
  const email = useMemo(() => (searchParams.get("email") || "").trim(), [searchParams]);

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        return;
      }

      try {
        await verifyEmailRequest(token);
        const next = `/login?mode=register&verified=1&email=${encodeURIComponent(email)}`;
        window.location.replace(next);
      } catch {
        const next = `/login?mode=register&verified=0&email=${encodeURIComponent(email)}`;
        window.location.replace(next);
      }
    };

    verify();
  }, [token, email]);

  if (!token) {
    return <Navigate to="/login?mode=register&verified=0" replace />;
  }

  return (
    <main className="login-page">
      <div className="auth-shell" key="verify-email">
        <section className="brand-panel">
          <div className="brand-badge">TC</div>
          <p className="brand-kicker">TOAN COFFEE SHOP</p>
          <h2>Dang xac thuc email</h2>
          <p className="brand-description">Vui long doi trong giay lat...</p>
        </section>

        <section className="login-card">
          <h1>Xac thuc email</h1>
          <p className="subtitle">He thong dang xu ly lien ket xac thuc cua ban.</p>
          <div className="status-message">
            <Spinner animation="border" size="sm" className="me-2" />
            Dang xu ly...
          </div>
        </section>
      </div>
    </main>
  );
}

export default VerifyEmail;
