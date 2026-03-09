import { useState } from 'react'
import { Spinner } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { loginRequest } from '../../services/authApi'

const AUTH_STORAGE_KEY = 'coffeefc_auth'

function LoginForm({ onSuccess, onError, onClearFeedback }) {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const saveAuth = (accessToken, refreshToken, user, remember) => {
    const storage = remember ? localStorage : sessionStorage
    localStorage.removeItem(AUTH_STORAGE_KEY)
    sessionStorage.removeItem(AUTH_STORAGE_KEY)

    storage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        accessToken,
        refreshToken,
        user,
      }),
    )
  }

  const validate = () => {
    const newErrors = {}

    if (!email.trim()) {
      newErrors.email = 'Email là bắt buộc.'
    }

    if (!password) {
      newErrors.password = 'Mật khẩu là bắt buộc.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!validate()) {
      return
    }

    setIsSubmitting(true)

    try {
      const response = await loginRequest({
        email: email.trim(),
        password,
      })

      if (!response.accessToken) {
        throw new Error('Backend chưa trả access token.')
      }

      const userData = response.user || { email: email.trim() }
      saveAuth(response.accessToken, response.refreshToken || '', userData, rememberMe)
      onSuccess('Đăng nhập thành công.')
      navigate('/')
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Có lỗi xảy ra, vui lòng thử lại.'
      onError(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value)
          setErrors({ ...errors, email: '' })
          onClearFeedback()
        }}
        className={errors.email ? 'input-error' : ''}
      />
      {errors.email && <span className="field-error">{errors.email}</span>}

      <label htmlFor="password">Mật khẩu</label>
      <div className="password-field">
        <input
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setErrors({ ...errors, password: '' })
            onClearFeedback()
          }}
          className={errors.password ? 'input-error' : ''}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        >
          {showPassword ? 'Ẩn' : 'Hiện'}
        </button>
      </div>
      {errors.password && <span className="field-error">{errors.password}</span>}

      <div className="login-options">
        <label className="remember-me" htmlFor="remember">
          <input
            id="remember"
            name="remember"
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => {
              setRememberMe(event.target.checked)
              onClearFeedback()
            }}
          />
          Ghi nhớ đăng nhập
        </label>
        <span>Quên mật khẩu?</span>
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Spinner animation="border" size="sm" className="me-2" />
            Đang xử lý...
          </>
        ) : (
          'Đăng nhập'
        )}
      </button>
    </form>
  )
}

export default LoginForm
