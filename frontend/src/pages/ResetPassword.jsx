import { useMemo, useState } from "react";
import { Alert, Spinner } from "react-bootstrap";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import "./Login.css";
import "./ResetPassword.css";
import { resetPasswordRequest } from "../services/authApi";
import { getAuth } from "../services/authStorage";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = useMemo(() => (searchParams.get("token") || "").trim(), [searchParams]);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  if (getAuth()) {
    return <Navigate to="/" replace />;
  }

  const showError = (text) => {
    setMessage(text);
    setMessageType("error");
  };

  const showSuccess = (text) => {
    setMessage(text);
    setMessageType("success");
  };

  const clearFeedback = () => {
    setMessage("");
    setMessageType("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!token) {
      showError("Link không hợp lệ hoặc thiếu token.");
      return;
    }

    if (!newPassword || !confirmPassword) {
      showError("Vui lòng nhập đầy đủ mật khẩu mới và xác nhận mật khẩu.");
      return;
    }

    if (newPassword !== confirmPassword) {
      showError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setSubmitting(true);
    clearFeedback();

    try {
      const result = await resetPasswordRequest({ token, newPassword, confirmPassword });
      showSuccess(result.message || "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      showError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="auth-shell" key="reset-password">
        <section className="brand-panel">
          <div className="brand-badge">TC</div>
          <p className="brand-kicker">TOAN COFFEE SHOP</p>
          <h2>Cập nhật mật khẩu mới.</h2>
          <p className="brand-description">Nhập mật khẩu mới để tiếp tục sử dụng tài khoản.</p>
        </section>

        <section className="login-card">
          <div className="box">
            <h1>Đặt lại mật khẩu</h1>
            <p className="subtitle">Liên kết reset có hiệu lực trong thời gian ngắn.</p>
          </div>

          {!token && (
            <Alert variant="danger" className="status-message">
              Link reset không hợp lệ. Vui lòng mở lại link trong email.
            </Alert>
          )}

          {message && (
            <Alert
              variant={messageType === "error" ? "danger" : "success"}
              className="status-message"
            >
              {message}
            </Alert>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="field-floating">
              <input
                id="new-password"
                type="password"
                placeholder=" "
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  clearFeedback();
                }}
                disabled={!token || submitting}
              />
              <label className="label" htmlFor="new-password">
                Mật khẩu mới
              </label>
            </div>

            <div className="field-floating">
              <input
                id="confirm-password"
                type="password"
                placeholder=" "
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearFeedback();
                }}
                disabled={!token || submitting}
              />
              <label className="label" htmlFor="confirm-password">
                Xác nhận mật khẩu mới
              </label>
            </div>

            <button type="submit" disabled={!token || submitting}>
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Đang cập nhật...
                </>
              ) : (
                "Cập nhật mật khẩu"
              )}
            </button>
          </form>

          <p className="register-hint reset-password-hint">
            <Link to="/login" className="text-link">
              Quay lại đăng nhập
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

export default ResetPassword;
