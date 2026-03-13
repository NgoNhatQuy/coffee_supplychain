import { useState } from 'react'
import { Spinner } from 'react-bootstrap'
import { registerRequest } from '../../services/authApi'

function RegisterForm({ onSuccess, onError, onClearFeedback, onSwitchToLogin }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validate = () => {
    const newErrors = {}

    if (!fullName.trim()) {
      newErrors.fullName = 'Họ và tên là bắt buộc.'
    }

    if (!email.trim()) {
      newErrors.email = 'Email là bắt buộc.'
    }

    if (!password) {
      newErrors.password = 'Mật khẩu là bắt buộc.'
    } else if (password.length < 8) {
      newErrors.password = 'Mật khẩu phải ít nhất 8 ký tự.'
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Vui lòng xác nhận mật khẩu.'
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const clearForm = () => {
    setFullName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
    setErrors({})
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!validate()) {
      return
    }

    setIsSubmitting(true)

    try {
      const response = await registerRequest({
        email: email.trim(),
        password,
        confirmPassword,
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
      })

      clearForm()
      onSuccess(response.message || 'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.')
      onSwitchToLogin()
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Có lỗi xảy ra, vui lòng thử lại.'
      onError(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    
    <form className="login-form" onSubmit={handleSubmit} >
      <label htmlFor="fullName">Họ và tên</label>
      <input
        id="fullName"
        name="fullName"
        type="text"
        placeholder="Nguyễn Văn A"
        value={fullName}
        onChange={(event) => {
          setFullName(event.target.value)
          setErrors({ ...errors, fullName: '' })
          onClearFeedback()
        }}
        className={errors.fullName ? 'input-error' : ''}
      />
      {errors.fullName && <span className="field-error">{errors.fullName}</span>}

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

      <label htmlFor="phone">Số điện thoại</label>
      <input
        id="phone"
        name="phone"
        type="tel"
        placeholder="0901234567"
        value={phone}
        onChange={(event) => {
          setPhone(event.target.value)
          onClearFeedback()
        }}
      />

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

      <label htmlFor="confirmPassword">Xác nhận mật khẩu</label>
      <div className="password-field">
        <input
          id="confirmPassword"
          name="confirmPassword"
          type={showConfirmPassword ? 'text' : 'password'}
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value)
            setErrors({ ...errors, confirmPassword: '' })
            onClearFeedback()
          }}
          className={errors.confirmPassword ? 'input-error' : ''}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
          aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
          title={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
        >
          {showConfirmPassword ? 'Ẩn' : 'Hiện'}
        </button>
      </div>
      {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Spinner animation="border" size="sm" className="me-2" />
            Đang xử lý...
          </>
        ) : (
          'Đăng ký'
        )}
      </button>
    </form>
  )
}

export default RegisterForm
