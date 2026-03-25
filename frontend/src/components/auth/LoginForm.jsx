import { useState } from 'react'
import { Spinner } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { loginRequest } from '../../services/authApi'
import { saveAuth } from '../../services/authStorage'

function LoginForm({ onSuccess, onError, onClearFeedback, onForgotPassword }) {
    const navigate = useNavigate()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [rememberMe, setRememberMe] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [errors, setErrors] = useState({})
    const [isSubmitting, setIsSubmitting] = useState(false)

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
            saveAuth(
                {
                    accessToken: response.accessToken,
                    refreshToken: response.refreshToken || '',
                    user: userData,
                },
                rememberMe,
            )
            onSuccess('Đăng nhập thành công.')
            
            const roles = userData.roles || []
            const isBackOffice = roles.some((role) =>
                ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF'].includes(role)
            )
            
            if (isBackOffice) {
                navigate('/admin/home')
            } else {
                navigate('/')
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Có lỗi xảy ra, vui lòng thử lại.'
            onError(errorMessage)
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <form className="login-form" onSubmit={handleSubmit}>
            <div className="field-floating field-floating--email">
                <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder=" "
                    value={email}
                    onChange={(event) => {
                        setEmail(event.target.value)
                        setErrors({ ...errors, email: '' })
                        onClearFeedback()
                    }}
                    className={errors.email ? 'input-error' : ''}
                />
                <label className="label" htmlFor="email">Email</label>
            </div>
            {errors.email && <span className="field-error">{errors.email}</span>}

            <div className="password-field field-floating">
                <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder=" "
                    autoComplete="current-password"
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
                    {showPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                            <line x1="1" y1="1" x2="23" y2="23"/>
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                            <circle cx="12" cy="12" r="3"/>
                        </svg>
                    )}
                </button>
                <label className="label" htmlFor="password">Mật khẩu</label>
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
                <span className="text-link forgot-link-bubble" role="button" tabIndex={0} onClick={onForgotPassword}>Quên mật khẩu?</span>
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
