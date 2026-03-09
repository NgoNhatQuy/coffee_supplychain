import { useState } from 'react'
import { Alert } from 'react-bootstrap'
import './Login.css'
import LoginForm from '../components/auth/LoginForm'
import RegisterForm from '../components/auth/RegisterForm'

function Login() {
  const [mode, setMode] = useState('login')
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const isLogin = mode === 'login'

  const switchMode = (newMode) => {
    setMode(newMode)
    setMessage('')
    setMessageType('')
  }

  const showSuccess = (text) => {
    setMessage(text)
    setMessageType('success')
  }

  const showError = (text) => {
    setMessage(text)
    setMessageType('error')
  }

  const clearFeedback = () => {
    setMessage('')
    setMessageType('')
  }

  return (
    <main className="login-page">
      <div className="auth-shell">
        <section className="brand-panel">
          <div className="brand-badge">TC</div>
          <p className="brand-kicker">TOÀN COFFEE SHOP</p>
          <h2>Fresh coffee, calm day.</h2>
          <p className="brand-description">Đăng nhập để bắt đầu trải nghiệm.</p>
        </section>

        <section className="login-card">
          <h1>{isLogin ? 'Đăng nhập' : 'Tạo tài khoản mới'}</h1>
          <p className="subtitle">
            {isLogin ? 'Chào mừng bạn quay lại Toàn Coffee Shop' : 'Điền thông tin để tạo tài khoản'}
          </p>

          <button type="button" className="google-btn">
            <span className="google-icon" aria-hidden="true">
              G
            </span>
            {isLogin ? 'Đăng nhập với Google' : 'Đăng ký với Google'}
          </button>

          <div className="divider" aria-hidden="true">
            <span>hoặc</span>
          </div>

          {message && (
            <Alert variant={messageType === 'error' ? 'danger' : 'success'} className="status-message">
              {message}
            </Alert>
          )}

          {isLogin ? (
            <LoginForm onSuccess={showSuccess} onError={showError} onClearFeedback={clearFeedback} />
          ) : (
            <RegisterForm
              onSuccess={showSuccess}
              onError={showError}
              onClearFeedback={clearFeedback}
              onSwitchToLogin={() => setMode('login')}
            />
          )}

          <p className="register-hint">
            {isLogin ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
            <button
              type="button"
              className="text-link"
              onClick={() => switchMode(isLogin ? 'register' : 'login')}
            >
              {isLogin ? 'Đăng ký ngay' : 'Đăng nhập'}
            </button>
          </p>
        </section>
      </div>
    </main>
  )
}

export default Login