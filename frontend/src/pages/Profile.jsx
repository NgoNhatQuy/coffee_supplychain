import { useState, useEffect } from 'react'
import { getMe, updateAccount, changePassword } from '../services/userApi'
import { getAuth, saveAuth } from '../services/authStorage'
import LoyaltyInfo from '../components/LoyaltyInfo'

function Profile() {
  const [profile, setProfile] = useState({ fullName: '', email: '', phone: '', address: '' })
  const [loading, setLoading] = useState(true)

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' })
  const [profileSaving, setProfileSaving] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwdMsg, setPwdMsg] = useState({ text: '', type: '' })
  const [pwdSaving, setPwdSaving] = useState(false)

  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      const data = await getMe()
      setProfile(data)
      setFullName(data.fullName || '')
      setPhone(data.phone || '')
      setAddress(data.address || '')
    } catch {
      setProfileMsg({ text: 'Không thể tải thông tin tài khoản.', type: 'danger' })
    } finally {
      setLoading(false)
    }
  }

  const resolveAvatarUrl = (url) => {
    if (!url) return ''
    if (url.startsWith('http://') || url.startsWith('https://')) return url

    const base = import.meta.env.VITE_API_BASE_URL || window.location.origin
    return `${base}${url}`
  }

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setProfileMsg({ text: 'Vui lòng chọn file ảnh hợp lệ.', type: 'danger' })
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileMsg({ text: 'Ảnh tối đa 5MB.', type: 'danger' })
      return
    }

    setSelectedAvatar(file)
    setAvatarPreview(URL.createObjectURL(file))
    setProfileMsg({ text: '', type: '' })
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setProfileSaving(true)
    setProfileMsg({ text: '', type: '' })

    try {
      const updated = await updateAccount({
        fullName: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        avatarFile: selectedAvatar,
      })

      setProfile(updated)
      setSelectedAvatar(null)
      setAvatarPreview('')

      const auth = getAuth()
      if (auth) {
        const isRemember = !!localStorage.getItem('coffeefc_auth')
        saveAuth(
          {
            ...auth,
            user: {
              ...auth.user,
              fullName: updated.fullName,
              avatarUrl: updated.avatarUrl,
            },
          },
          isRemember,
        )
      }

      setProfileMsg({ text: 'Cập nhật thông tin thành công!', type: 'success' })
    } catch (err) {
      setProfileMsg({ text: err.response?.data?.message || 'Cập nhật thất bại.', type: 'danger' })
    } finally {
      setProfileSaving(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPwdSaving(true)
    setPwdMsg({ text: '', type: '' })

    if (newPassword !== confirmPassword) {
      setPwdMsg({ text: 'Mật khẩu xác nhận không khớp.', type: 'danger' })
      setPwdSaving(false)
      return
    }

    try {
      await changePassword({ currentPassword, newPassword, confirmPassword })
      setPwdMsg({ text: 'Đổi mật khẩu thành công!', type: 'success' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPwdMsg({ text: err.response?.data?.message || 'Đổi mật khẩu thất bại.', type: 'danger' })
    } finally {
      setPwdSaving(false)
    }
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--cf-text-muted)' }}>Đang tải...</div>
  }

  return (
    <div style={{ maxWidth: 720 }}>
      {/* ── Loyalty Info ── */}
      <LoyaltyInfo />

      {/* ── Profile Info ── */}
      <div className="cf-card" style={{ marginBottom: '1.5rem' }}>
        <div className="cf-card-header">
          <h5>Thông tin cá nhân</h5>
        </div>
        <div className="cf-card-body">
          {profileMsg.text && (
            <div className={`cf-alert ${profileMsg.type}`}>
              <span>{profileMsg.text}</span>
              <button className="cf-alert-close" onClick={() => setProfileMsg({ text: '', type: '' })}>×</button>
            </div>
          )}
          <form onSubmit={handleUpdateProfile}>
            <div className="cf-form-group">
              <label className="cf-form-label">Avatar</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <img
                  src={avatarPreview || resolveAvatarUrl(profile.avatarUrl) || '/ToanCoffeeShop.png'}
                  alt="Avatar"
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1px solid var(--cf-border)',
                  }}
                />
                <div style={{ flex: 1, minWidth: 220 }}>
                  <input
                    className="cf-input"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                  />
                  <div className="cf-form-hint">Chấp nhận ảnh JPG/PNG/WebP, tối đa 5MB.</div>
                </div>
              </div>
            </div>

            <div className="cf-form-group">
              <label className="cf-form-label">Email</label>
              <input className="cf-input" type="email" value={profile.email || ''} disabled style={{ opacity: 0.6 }} />
              <div className="cf-form-hint">Email không thể thay đổi.</div>
            </div>

            <div className="cf-form-group">
              <label className="cf-form-label">Họ và tên</label>
              <input className="cf-input" type="text" value={fullName}
                onChange={(e) => setFullName(e.target.value)} placeholder="Nguyễn Văn A" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              <div className="cf-form-group">
                <label className="cf-form-label">Số điện thoại</label>
                <input className="cf-input" type="tel" value={phone}
                  onChange={(e) => setPhone(e.target.value)} placeholder="0901234567" />
              </div>
              <div className="cf-form-group">
                <label className="cf-form-label">Địa chỉ</label>
                <input className="cf-input" type="text" value={address}
                  onChange={(e) => setAddress(e.target.value)} placeholder="123 Đường ABC, TP.HCM" />
              </div>
            </div>

            <button type="submit" className="cf-btn primary" disabled={profileSaving}>
              {profileSaving ? 'Đang lưu...' : 'Cập nhật'}
            </button>
          </form>
        </div>
      </div>

      {/* ── Change Password ── */}
      <div className="cf-card">
        <div className="cf-card-header">
          <h5>Đổi mật khẩu</h5>
        </div>
        <div className="cf-card-body">
          {pwdMsg.text && (
            <div className={`cf-alert ${pwdMsg.type}`}>
              <span>{pwdMsg.text}</span>
              <button className="cf-alert-close" onClick={() => setPwdMsg({ text: '', type: '' })}>×</button>
            </div>
          )}
          <form onSubmit={handleChangePassword}>
            <div className="cf-form-group">
              <label className="cf-form-label">Mật khẩu hiện tại</label>
              <input className="cf-input" type="password" value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div className="cf-form-group">
              <label className="cf-form-label">Mật khẩu mới</label>
              <input className="cf-input" type="password" value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
            <div className="cf-form-group">
              <label className="cf-form-label">Xác nhận mật khẩu mới</label>
              <input className="cf-input" type="password" value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)} required />
            </div>
            <button type="submit" className="cf-btn warning" disabled={pwdSaving}>
              {pwdSaving ? 'Đang xử lý...' : 'Đổi mật khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Profile
