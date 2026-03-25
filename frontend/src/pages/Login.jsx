import { useEffect, useState } from "react";
import { Alert, Spinner } from "react-bootstrap";
import { Navigate, useSearchParams } from "react-router-dom";
import "./Login.css";
import LoginForm from "../components/auth/LoginForm";
import RegisterForm from "../components/auth/RegisterForm";
import { forgotPasswordRequest } from "../services/authApi";
import { getAuth } from "../services/authStorage";

function Login() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const [mode, setMode] = useState(initialMode);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const isLogin = mode === "login";
  const isForgot = mode === "forgot";
  const verifiedParam = searchParams.get("verified");
  const verifiedEmail = (searchParams.get("email") || "").trim();
    const auth = getAuth();

  
  useEffect(() => {
    if (initialMode === "register") {
      setMode("register");
    }
  }, [initialMode]);

  if (auth) {
  const roles = auth.user?.roles || [];
  const isBackOffice = roles.some((role) =>
    ["ROLE_ADMIN", "ROLE_MANAGER", "ROLE_STAFF"].includes(role)
  );

  return <Navigate to={isBackOffice ? "/admin/home" : "/"} replace />;
}

  const switchMode = (newMode) => {
    setMode(newMode);
    setMessage("");
    setMessageType("");
  };

  const showSuccess = (text) => {
    setMessage(text);
    setMessageType("success");
  };

  const showError = (text) => {
    setMessage(text);
    setMessageType("error");
  };

  const clearFeedback = () => {
    setMessage("");
    setMessageType("");
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    if (!forgotEmail.trim()) {
      showError("Vui lòng nhập email.");
      return;
    }
    setForgotSubmitting(true);
    clearFeedback();
    try {
      const result = await forgotPasswordRequest(forgotEmail.trim());
      showSuccess(result.message);
    } catch (error) {
      showError(error.message);
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="auth-shell" key={mode}>
        <section className="brand-panel">
          <div className="brand-badge">TC</div>
          <p className="brand-kicker">TOÀN COFFEE SHOP</p>
          <h2>Fresh coffee, calm day.</h2>
          <p className="brand-description">Đăng nhập để bắt đầu trải nghiệm.</p>
        </section>

        <section className="login-card">
          <div className="box">
            <h1>
              {isForgot
                ? "Quên mật khẩu"
                : isLogin
                  ? "Đăng nhập"
                  : "Tạo tài khoản mới"}
            </h1>
            <p className="subtitle">
              {isForgot
                ? "Nhập email của bạn để nhận link đặt lại mật khẩu"
                : isLogin
                  ? "Chào mừng bạn quay lại Toàn Coffee Shop"
                  : "Điền thông tin để tạo tài khoản"}
            </p>
          </div>
          

          {message && (
            <Alert
              variant={messageType === "error" ? "danger" : "success"}
              className="status-message"
            >
              {message}
            </Alert>
          )}

          {isForgot ? (
            <form className="login-form" onSubmit={handleForgotPassword}>
              <div className="field-floating field-floating--email">
                <input
                  id="forgot-email"
                  type="email"
                  placeholder=" "
                  value={forgotEmail}
                  onChange={(e) => {
                    setForgotEmail(e.target.value);
                    clearFeedback();
                  }}
                />
                <label className="label" htmlFor="forgot-email">
                  Email
                </label>
              </div>
              <button type="submit" disabled={forgotSubmitting}>
                {forgotSubmitting ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Đang gửi...
                  </>
                ) : (
                  "Gửi link đặt lại mật khẩu"
                )}
              </button>
            </form>
          ) : isLogin ? (
            <LoginForm
              onSuccess={showSuccess}
              onError={showError}
              onClearFeedback={clearFeedback}
              onForgotPassword={() => switchMode("forgot")}
            />
          ) : (

            <RegisterForm 
              onSuccess={showSuccess}
              onError={showError}
              onClearFeedback={clearFeedback}
              onSwitchToLogin={() => setMode("login")}
              initialVerified={verifiedParam === "1"}
              initialVerifyFailed={verifiedParam === "0"}
              initialVerifiedEmail={verifiedEmail}
            />
          )}

          <p className="register-hint">
            {isForgot ? (
              <button
                type="button"
                className="text-link"
                onClick={() => switchMode("login")}
              >
                ← Quay lại đăng nhập
              </button>
            ) : (
              <>
                {isLogin ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
                <button
                  type="button"
                  className="text-link"
                  onClick={() => switchMode(isLogin ? "register" : "login")}
                >
                  {isLogin ? "Đăng ký ngay" : "Đăng nhập"}
                </button>
              </>
            )}
          </p>
        </section>
      </div>
    </main>
  );
}

export default Login;
