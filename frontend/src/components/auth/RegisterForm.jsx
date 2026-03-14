import { useEffect, useRef, useState } from 'react'
import { Spinner } from 'react-bootstrap'
import {
  getVerificationStatusRequest,
  requestRegistrationVerificationRequest,
  registerRequest,
} from '../../services/authApi'

function RegisterForm({
  onSuccess,
  onError,
  onClearFeedback,
  onSwitchToLogin,
  initialVerified = false,
  initialVerifyFailed = false,
  initialVerifiedEmail = '',
}) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSendingVerification, setIsSendingVerification] = useState(false)
  const [verificationState, setVerificationState] = useState('idle')
  const [verificationMessage, setVerificationMessage] = useState('')
  const [countdown, setCountdown] = useState(120)

  const countdownRef = useRef(null)
  const pollingRef = useRef(null)

  const stopPolling = () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current)
      countdownRef.current = null
    }
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
      pollingRef.current = null
    }
  }

  useEffect(() => {
    return () => stopPolling()
  }, [])

  useEffect(() => {
    const normalizedInitialEmail = initialVerifiedEmail.trim().toLowerCase()
    if (!normalizedInitialEmail) {
      return
    }

    setEmail(normalizedInitialEmail)
    if (initialVerified) {
      setVerificationState('success')
      setVerificationMessage('Email đã xác thực thành công.')
      setCountdown(0)
    } else if (initialVerifyFailed) {
      setVerificationState('failed')
      setVerificationMessage('Xác thực email thất bại hoặc link đã hết hạn.')
      setCountdown(0)
    }
  }, [initialVerified, initialVerifyFailed, initialVerifiedEmail])

  const resetVerificationStatus = () => {
    stopPolling()
    setVerificationState('idle')
    setVerificationMessage('')
    setCountdown(120)
  }

  const validateVerificationFields = () => {
    const newErrors = {}

    if (!email.trim()) {
      newErrors.email = 'Email là bắt buộc.'
    }

    setErrors((prev) => ({
      ...prev,
      email: newErrors.email || '',
    }))
    return Object.keys(newErrors).length === 0
  }
  const startWaitingVerification = (targetEmail) => {
    stopPolling()
    setVerificationState('waiting')
    setVerificationMessage('Đã gửi mail xác thực. Vui lòng bấm link trong 120 giây.')
    setCountdown(120)

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          stopPolling()
          setVerificationState('failed')
          setVerificationMessage('Quá 120 giây chưa xác thực. Vui lòng gửi lại mail.')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    pollingRef.current = setInterval(async () => {
      try {
        const result = await getVerificationStatusRequest(targetEmail)
        if (result.verified) {
          stopPolling()
          setVerificationState('success')
          setVerificationMessage('Email đã xác thực thành công.')
        }
      } catch {
        // ignore polling errors
      }
    }, 12000)
  }

  const handleSendVerification = async () => {
    if (!validateVerificationFields()) {
      return
    }

    setIsSendingVerification(true)
    resetVerificationStatus()
    onClearFeedback()

    try {
      const normalizedEmail = email.trim().toLowerCase()
      await requestRegistrationVerificationRequest(normalizedEmail)
      startWaitingVerification(normalizedEmail)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Không thể gửi mail xác thực.'
      setVerificationState('failed')
      setVerificationMessage(errorMessage)
      onError(errorMessage)
    } finally {
      setIsSendingVerification(false)
    }
  }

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
    setAddress('')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
    setErrors({})
    resetVerificationStatus()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!validate()) {
      return
    }

    if (verificationState !== 'success') {
      onError('Vui lòng xác thực email trước khi tạo tài khoản.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await registerRequest({
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
      })

      clearForm()
      onSuccess(response.message || 'Đăng ký thành công. Bạn có thể đăng nhập ngay.')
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
          resetVerificationStatus()
          onClearFeedback()
        }}
        className={errors.email ? 'input-error' : ''}
      />
      {errors.email && <span className="field-error">{errors.email}</span>}

      <div className="email-verification-row">
        <button
          type="button"
          className="email-verify-btn"
          onClick={handleSendVerification}
          disabled={isSendingVerification || verificationState === 'waiting'}
        >
          {isSendingVerification ? (
            <>
              <Spinner animation="border" size="sm" className="me-2" />
              Đang gửi...
            </>
          ) : verificationState === 'waiting' ? (
            `Đang chờ xác thực (${countdown}s)`
          ) : (
            'Gửi xác thực email'
          )}
        </button>
        <span className={`verify-badge verify-badge--${verificationState}`}>
          {verificationState === 'success' ? '✓' : verificationState === 'failed' ? '✕' : '•'}
        </span>
      </div>
      {verificationMessage && <span className="field-help">{verificationMessage}</span>}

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

      <label htmlFor="address">Địa chỉ</label>
      <input
        id="address"
        name="address"
        type="text"
        placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
        value={address}
        onChange={(event) => {
          setAddress(event.target.value)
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

      <button type="submit" disabled={isSubmitting || verificationState !== 'success'}>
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
